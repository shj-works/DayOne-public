"use client";

import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { VILLAGE_DOWNLOAD_BYTES, VILLAGE_RESIDENTS, VILLAGE_SKY } from "../village";
import { downloadResidents } from "../village-download";
import type { VillageScene } from "../village-scene";

// 화면 단계. 단추를 누를 때까지 파일을 받지 않는다(idle). 단추를 누르면 받는 중(loading)을 거쳐 준비 끝(ready)이 된다.
// 불러오기에 실패하면 error 이고, 다시 시도 단추로 처음부터 불러온다.
type Status =
  | { kind: "idle" }
  | { kind: "loading"; loaded: number }
  | { kind: "ready" }
  | { kind: "error" };

// AI 마을 3D 화면. 방문자가 단추를 누르면 주민 VRM 파일과 3D 그리기 라이브러리(three, three-vrm)를 받아 이 브라우저에서 그린다.
// 라이브러리는 단추를 누른 뒤에만 받으므로, 단추를 누르지 않은 방문자는 받지 않는다.
export function VillageViewer() {
  const t = useTranslations("Village");
  const format = useFormatter();
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [attempt, setAttempt] = useState(0);
  const stageRef = useRef<HTMLDivElement>(null);

  // attempt 가 바뀔 때(마을 보기, 다시 시도) 파일과 라이브러리를 함께 받고 3D 화면을 만든다. 이전 화면은 정리 단계에서 푼다.
  // 다른 화면으로 옮기면 Next.js 가 이 화면을 숨기면서 정리 단계를 부르므로 받기를 멈추고 그래픽 장치 메모리도 푼다.
  // 돌아오면 같은 attempt 로 다시 불러온다.
  useEffect(() => {
    if (attempt === 0) return;
    const controller = new AbortController();
    let village: VillageScene | null = null;
    void (async () => {
      try {
        const [{ mountVillage }, files] = await Promise.all([
          import("../village-scene"),
          downloadResidents(controller.signal, (loaded) => setStatus({ kind: "loading", loaded })),
        ]);
        const stage = stageRef.current;
        if (stage === null) throw new Error("3D 화면 자리가 없습니다");
        const mounted = await mountVillage(stage, files, controller.signal);
        // 준비가 끝나는 사이에 정리 단계가 지나갔으면 방금 만든 화면을 바로 푼다.
        if (controller.signal.aborted) {
          mounted.dispose();
          return;
        }
        village = mounted;
        setStatus({ kind: "ready" });
      } catch {
        if (controller.signal.aborted) return;
        // 한 파일이 실패해도 다른 파일은 계속 받고 있으므로 멈춘다.
        controller.abort();
        setStatus({ kind: "error" });
      }
    })();
    return () => {
      controller.abort();
      village?.dispose();
    };
  }, [attempt]);

  function start() {
    setStatus({ kind: "loading", loaded: 0 });
    setAttempt((current) => current + 1);
  }

  function megabytes(bytes: number): string {
    return format.number(bytes / 1_000_000, {
      style: "unit",
      unit: "megabyte",
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    });
  }

  return (
    <section className="card-surface flex flex-col gap-4 p-4">
      <div
        className="relative aspect-[4/3] w-full overflow-hidden rounded-lg sm:aspect-video"
        style={{ backgroundColor: VILLAGE_SKY }}
      >
        {/* 3D 캔버스가 들어가는 자리. React 는 이 안을 건드리지 않고, village-scene.ts 가 캔버스를 넣고 뺀다. */}
        <div ref={stageRef} className="absolute inset-0" />

        {status.kind !== "ready" && (
          <div className="absolute inset-0 flex items-center justify-center p-4">
            <div className="flex w-full max-w-sm flex-col items-center gap-3 rounded-lg bg-background/90 p-4 text-center">
              {status.kind === "idle" && (
                <>
                  <p className="text-sm text-muted-foreground">
                    {t("loadNote", { size: megabytes(VILLAGE_DOWNLOAD_BYTES) })}
                  </p>
                  <Button onClick={start}>{t("loadButton")}</Button>
                </>
              )}

              {status.kind === "loading" && (
                <div className="flex w-full flex-col gap-2">
                  <div
                    role="progressbar"
                    aria-label={t("progressLabel")}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round((status.loaded / VILLAGE_DOWNLOAD_BYTES) * 100)}
                    className="h-2 rounded-full bg-muted"
                  >
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${(status.loaded / VILLAGE_DOWNLOAD_BYTES) * 100}%` }}
                    />
                  </div>
                  {/* 파일을 다 받은 뒤에도 라이브러리 받기와 주민 세우기가 남으므로, 그때는 준비 중이라고 적는다. */}
                  <p className="text-sm text-muted-foreground tabular-nums">
                    {status.loaded < VILLAGE_DOWNLOAD_BYTES
                      ? t("loading", {
                          loaded: megabytes(status.loaded),
                          total: megabytes(VILLAGE_DOWNLOAD_BYTES),
                        })
                      : t("preparing")}
                  </p>
                </div>
              )}

              {status.kind === "error" && (
                <div role="alert" className="flex flex-col items-center gap-3">
                  <p className="text-sm">{t("loadError")}</p>
                  <Button variant="outline" onClick={start}>
                    {t("retry")}
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <ul aria-label={t("residentsLabel")} className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
        {VILLAGE_RESIDENTS.map(({ id, model, color }) => (
          <li key={id} className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="size-3 shrink-0 rounded-full border border-border"
              style={{ backgroundColor: color }}
            />
            <span className="font-medium">{t(`residents.${id}.name`)}</span>
            <span className="text-muted-foreground">
              {model} · {t(`residents.${id}.company`)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

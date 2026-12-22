"use client";

import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { NEXT_TOKEN_DOWNLOAD_BYTES, NEXT_TOKEN_RUNTIME_BYTES } from "../next-token-source";
import type { NextTokenReply, NextTokenRequest, NextTokenSequence } from "../next-token.worker";
import { type TokenGroup, tokenGroups, tokenText } from "../token-pieces";
import { Bar, CandidateText, type NextTokenStep, PERCENT, SMALLEST, Tag } from "./next-token-game";
import { VisibleText } from "./token-chips";

// 넣을 수 있는 문장 길이. textarea 의 maxLength 라서 UTF-16 단위로 센다.
const MAX_LENGTH = 200;

// 화면 단계. 처음에는 이 브라우저가 모델을 돌릴 수 있는지 확인하고(checking), 못 돌리면 안내만 보인다(unsupported).
// 돌릴 수 있으면 단추를 누를 때까지 파일을 받지 않는다(idle). 단추를 누르면 받는 중(loading)을 거쳐 준비 끝(ready)이 된다.
// 불러오기에 실패하면 error 이고, 다시 시도 단추로 처음부터 불러온다.
type Status =
  | { kind: "checking" }
  | { kind: "unsupported" }
  | { kind: "idle" }
  | { kind: "loading"; loaded: number; total: number }
  | { kind: "ready" }
  | { kind: "error" };

// 계산 요청. seq 는 요청마다 늘리는 번호이고, picked 는 후보를 눌러 만든 요청인지다.
type Request = { seq: number; text: string; appended: number[]; picked: boolean };

// 마지막으로 받은 계산 결과. 계산에 실패하면 error 이고, 넣은 문장은 입력 칸에 그대로 둔다.
type Reply =
  | { kind: "result"; seq: number; sequence: NextTokenSequence; step: NextTokenStep }
  | { kind: "error"; seq: number };

// 문장의 칸 하나. picked 는 눌러 붙인 조각에서 시작하는 칸이다.
type SentenceChip = { group: TokenGroup; picked: boolean };

// 브라우저의 WebGPU 입구. 이 저장소의 TypeScript 설정에는 WebGPU 타입이 없어서 여기서 쓰는 부분만 적는다.
type GpuNavigator = Navigator & {
  gpu?: {
    requestAdapter(options?: {
      powerPreference?: "low-power" | "high-performance";
    }): Promise<{ features: { has(name: string): boolean } } | null>;
  };
};

// 내 문장으로 해 보기. 방문자가 넣은 문장 뒤에 올 조각의 확률을 방문자 브라우저가 모델을 받아 웹 워커(next-token.worker.ts)에서 계산한다.
// 후보를 누르면 문장 뒤에 붙이고 다시 계산한다. 넣은 문장은 이 브라우저 밖으로 나가지 않는다.
export function NextTokenLive() {
  const t = useTranslations("NextTokenLive");
  const tGame = useTranslations("NextToken");
  const format = useFormatter();
  const [status, setStatus] = useState<Status>({ kind: "checking" });
  const [attempt, setAttempt] = useState(0);
  const [text, setText] = useState(() => t("initialText"));
  const [request, setRequest] = useState<Request | null>(null);
  const [reply, setReply] = useState<Reply | null>(null);
  const workerRef = useRef<Worker | null>(null);
  const seqRef = useRef(0);

  // 요청을 보냈는데 그 답이 아직 안 왔으면 계산 중이다. 계산 중에는 후보 단추를 막는다.
  const pending = request !== null && reply?.seq !== request.seq;
  const result = reply?.kind === "result" ? reply : null;
  const chips = result === null ? [] : sentenceChips(result.sequence);
  const hasPartial =
    result?.step.candidates.some((candidate) => tokenText(candidate.token, candidate.added).partial) ??
    false;

  // 화면을 열면 WebGPU 와 16비트 계산(shader-f16)을 쓸 수 있는지 확인한다. 모델 파일(q4f16)은 둘 다 있어야 돈다.
  // ONNX Runtime 이 그래픽 장치를 고를 때와 같은 조건(high-performance)으로 묻는다.
  // 다른 화면에 다녀오면 이 확인이 다시 돌지만, 확인 중일 때만 단계를 바꾸므로 이미 정해진 단계는 그대로다.
  useEffect(() => {
    const gpu = (navigator as GpuNavigator).gpu;
    const check =
      gpu === undefined
        ? Promise.resolve(false)
        : gpu.requestAdapter({ powerPreference: "high-performance" }).then(
            (adapter) => adapter?.features.has("shader-f16") === true,
            () => false,
          );
    void check.then((supported) =>
      setStatus((current) =>
        current.kind === "checking" ? { kind: supported ? "idle" : "unsupported" } : current,
      ),
    );
  }, []);

  // attempt 가 바뀔 때(받고 시작하기, 다시 시도) 워커를 새로 만들고, 이전 워커는 정리 단계에서 끝낸다.
  // 다른 화면으로 옮기면 Next.js 가 이 화면을 숨기면서 정리 단계를 부르므로 워커도 끝나고 그래픽 장치 메모리도 풀린다.
  // 돌아오면 같은 attempt 로 워커를 다시 만들고, 새 워커는 브라우저 저장소에 넣어 둔 파일을 다시 읽는다.
  useEffect(() => {
    if (attempt === 0) return;
    const worker = new Worker(new URL("../next-token.worker.ts", import.meta.url), {
      type: "module",
    });
    worker.onmessage = (event: MessageEvent<NextTokenReply>) => {
      const message = event.data;
      switch (message.type) {
        case "progress":
          setStatus({ kind: "loading", loaded: message.loaded, total: message.total });
          break;
        case "ready":
          setStatus({ kind: "ready" });
          break;
        case "load-error":
          setStatus({ kind: "error" });
          break;
        // 새 요청을 보낸 뒤 늦게 온 답은 버리고, 마지막으로 보낸 요청의 답만 보인다.
        case "result":
          if (message.seq === seqRef.current) {
            setReply({
              kind: "result",
              seq: message.seq,
              sequence: message.sequence,
              step: message.step,
            });
          }
          break;
        case "predict-error":
          if (message.seq === seqRef.current) setReply({ kind: "error", seq: message.seq });
          break;
      }
    };
    // 워커 파일을 못 불러오거나 워커 안에서 못 잡은 오류가 나면 불러오기 실패와 같게 다룬다.
    worker.onerror = () => setStatus({ kind: "error" });
    workerRef.current = worker;
    worker.postMessage({ type: "load" } satisfies NextTokenRequest);
    return () => {
      worker.terminate();
      workerRef.current = null;
    };
  }, [attempt]);

  // 준비가 끝났고 답을 아직 못 받은 요청이 있으면 워커에 보낸다.
  // 다른 화면에 다녀오는 사이 워커가 바뀌었으면 새 워커에 다시 보낸다.
  useEffect(() => {
    if (status.kind !== "ready" || request === null || !pending) return;
    workerRef.current?.postMessage({
      type: "predict",
      seq: request.seq,
      text: request.text,
      appended: request.appended,
    } satisfies NextTokenRequest);
  }, [status.kind, request, pending]);

  function start() {
    setStatus({ kind: "loading", loaded: 0, total: NEXT_TOKEN_DOWNLOAD_BYTES });
    setAttempt((current) => current + 1);
  }

  function send(next: Omit<Request, "seq">) {
    seqRef.current += 1;
    setRequest({ ...next, seq: seqRef.current });
  }

  // 후보를 누르면 지금 문장 뒤에 그 조각을 붙여 다시 계산한다.
  function pick(id: number) {
    if (request === null) return;
    send({ text: request.text, appended: [...request.appended, id], picked: true });
  }

  function statusText(): string {
    if (request === null) return "";
    if (pending) return t("computing");
    return t(reply?.kind === "error" ? "predictError" : "addHint");
  }

  function percent(value: number): string {
    if (value < SMALLEST) return tGame("under", { value: format.number(SMALLEST, PERCENT) });
    return format.number(value, PERCENT);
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
      <div className="flex flex-col gap-1">
        <h2 className="font-medium">{t("title")}</h2>
        <p className="text-sm text-muted-foreground">{t("note")}</p>
      </div>

      {status.kind === "checking" && (
        <p className="text-sm text-muted-foreground">{t("checking")}</p>
      )}

      {status.kind === "unsupported" && <p className="text-sm">{t("unsupported")}</p>}

      {status.kind === "idle" && (
        <div className="flex flex-col items-start gap-3">
          <p className="text-sm text-muted-foreground">
            {t("loadNote", {
              size: megabytes(NEXT_TOKEN_DOWNLOAD_BYTES),
              runtime: megabytes(NEXT_TOKEN_RUNTIME_BYTES),
            })}
          </p>
          <Button onClick={start}>{t("loadButton")}</Button>
        </div>
      )}

      {status.kind === "loading" && (
        <div className="flex flex-col gap-2">
          <div
            role="progressbar"
            aria-label={t("progressLabel")}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round((status.loaded / status.total) * 100)}
            className="h-2 rounded-full bg-muted"
          >
            <div
              className="h-full rounded-full bg-primary"
              style={{ width: `${(status.loaded / status.total) * 100}%` }}
            />
          </div>
          {/* 모델 파일을 다 받은 뒤에도 실행 파일 받기(처음 한 번, 이 막대에는 안 잡힌다)와 그래픽 장치에 모델 올리기가 남으므로, 그때는 준비 중이라고 적는다. */}
          <p className="text-sm text-muted-foreground tabular-nums">
            {status.loaded < status.total
              ? t("loading", { loaded: megabytes(status.loaded), total: megabytes(status.total) })
              : t("preparing")}
          </p>
          {/* 다른 화면으로 옮기면 이 화면이 워커를 끝내고, 라이브러리는 파일을 끝까지 받은 뒤에만 브라우저 저장소에 넣는다.
              그래서 준비가 끝나기 전에 옮기면 다 받지 못한 파일(모델 파일, 준비 중에 받는 실행 파일)은 돌아온 뒤 처음부터 다시 받는다. */}
          <p className="text-xs text-muted-foreground">{t("leaveNote")}</p>
        </div>
      )}

      {status.kind === "error" && (
        <div role="alert" className="flex flex-col items-start gap-3">
          <p className="text-sm">{t("loadError")}</p>
          <Button variant="outline" onClick={start}>
            {t("retry")}
          </Button>
        </div>
      )}

      {status.kind === "ready" && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col items-start gap-2">
            <label className="flex w-full flex-col gap-1.5 text-sm">
              <span className="font-medium">{t("inputLabel", { max: MAX_LENGTH })}</span>
              <textarea
                value={text}
                maxLength={MAX_LENGTH}
                rows={2}
                onChange={(event) => setText(event.target.value)}
                className="w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-2 text-base transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm dark:bg-input/30"
              />
            </label>
            <Button
              disabled={text === ""}
              onClick={() => send({ text, appended: [], picked: false })}
            >
              {t("submit")}
            </Button>
          </div>

          {/* 계산 중, 실패, 다음에 할 일 안내가 같은 자리를 쓴다. 이 줄은 늘 화면에 있어서, 글이 바뀌면 화면 읽기 프로그램이 읽어 준다. */}
          <p role="status" className="text-sm font-medium">
            {statusText()}
          </p>

          {result !== null && (
            <>
              <div className="flex flex-col gap-2">
                <ul aria-label={tGame("sentenceLabel")} className="flex flex-wrap gap-1">
                  {chips.map(({ group, picked }, index) => (
                    <li
                      key={index}
                      className={cn(
                        "rounded-md border-2 px-1.5 py-0.5 text-sm",
                        picked ? "border-primary bg-primary/10" : "border-transparent bg-muted",
                      )}
                    >
                      <VisibleText text={group.text} />
                    </li>
                  ))}
                </ul>
                {chips.some((chip) => chip.picked) && (
                  <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <span
                      aria-hidden="true"
                      className="size-3.5 shrink-0 rounded-sm border-2 border-primary bg-primary/10"
                    />
                    {t("pickedLegend")}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-3">
                <h3 className="text-sm font-medium">{tGame("barsLabel")}</h3>
                <ul className="flex flex-col gap-3">
                  {result.step.candidates.map((candidate, index) => (
                    // 답마다 key 가 바뀌어 단추를 새로 만든다. 그래야 아래 autoFocus 가 새 답에서 다시 동작한다.
                    <li key={`${result.seq}-${candidate.id}`} className="flex flex-col gap-1">
                      <div className="flex items-center justify-between gap-3 text-sm">
                        <span className="flex flex-wrap items-center gap-1.5">
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={pending}
                            // 누른 단추는 계산 동안 막혔다가 새 후보로 바뀌므로 새 첫 후보로 초점을 옮긴다.
                            // 문장을 새로 넣어 계산한 결과에서는 초점을 뺏지 않는다.
                            autoFocus={request?.picked === true && index === 0}
                            onClick={() => pick(candidate.id)}
                          >
                            <CandidateText candidate={candidate} />
                          </Button>
                          {index === 0 && <Tag>{tGame("modelPick")}</Tag>}
                        </span>
                        <span className="text-muted-foreground tabular-nums">
                          {percent(candidate.p)}
                        </span>
                      </div>
                      <Bar value={candidate.p} className="bg-primary" />
                    </li>
                  ))}
                  <li className="flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-3 text-sm">
                      <span>{tGame("rest")}</span>
                      <span className="text-muted-foreground tabular-nums">
                        {percent(result.step.rest)}
                      </span>
                    </div>
                    <Bar value={result.step.rest} className="bg-muted-foreground" />
                  </li>
                </ul>
                <p className="text-xs text-muted-foreground">{tGame("barsNote")}</p>
              </div>

              <div className="flex flex-col gap-1 text-xs text-muted-foreground">
                {hasPartial && <p>{tGame("partialNote")}</p>}
                <p>{tGame("markNote")}</p>
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
}

// 문장 칸 목록. 넣은 문장의 조각 뒤에 눌러 붙인 조각을 이어 칸으로 묶고, 붙인 조각에서 시작하는 칸은 picked 로 표시한다.
function sentenceChips(sequence: NextTokenSequence): SentenceChip[] {
  const groups = tokenGroups(sequence.tokens, sequence.ids, sequence.added);
  const chips: SentenceChip[] = [];
  let start = 0;
  for (const group of groups) {
    chips.push({ group, picked: start >= sequence.promptLength });
    start += group.ids.length;
  }
  return chips;
}

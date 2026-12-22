"use client";

import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { countCharacters, type TokenGroup } from "../token-pieces";
import { TOKENIZER_JSON_BYTES } from "../tokenizer-source";
import type { TokenizerReply, TokenizerRequest } from "../tokenizer.worker";
import { TokenChips, TokenLegend } from "./token-chips";

// 직접 넣을 수 있는 글 길이. textarea 의 maxLength 라서 UTF-16 단위로 센다.
const MAX_LENGTH = 2000;

// 예시 단추. 단추 이름은 messages 의 Tokenizer.exampleLabels, 넣을 글은 Tokenizer.examples 에 있다.
const EXAMPLES = ["numbers", "rare", "code"] as const;

// 화면 단계. 처음(idle)에는 파일을 받지 않고, 단추를 누르면 받는 중, 푸는 중을 거쳐 준비 끝이 된다.
// 받기에 실패하면 error 이고, 다시 시도 단추로 처음부터 받는다.
type Status =
  | { kind: "idle" }
  | { kind: "loading"; loaded: number; total: number }
  | { kind: "preparing" }
  | { kind: "ready" }
  | { kind: "error" };

// 마지막으로 보낸 글의 쪼갠 결과. 쪼개다 실패하면 error 이고, 넣은 글은 그대로 둔다.
type Result = { kind: "groups"; groups: TokenGroup[]; tokenCount: number } | { kind: "error" };

// 직접 쪼개 보기. 토크나이저 파일을 방문자 브라우저가 받아 웹 워커(tokenizer.worker.ts)에서 돌린다.
// 넣은 글은 이 브라우저 밖으로 나가지 않는다.
export function TokenizerPlayground({ initialText }: { initialText: string }) {
  const t = useTranslations("Tokenizer");
  const format = useFormatter();
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [attempt, setAttempt] = useState(0);
  const [text, setText] = useState(initialText);
  const [result, setResult] = useState<Result | null>(null);
  const workerRef = useRef<Worker | null>(null);
  const seqRef = useRef(0);

  // attempt 가 바뀔 때(받고 시작하기, 다시 시도) 워커를 새로 만들고, 이전 워커는 정리 단계에서 끝낸다.
  // 다른 화면으로 옮기면 Next.js 가 이 화면을 숨기면서 정리 단계를 부르므로 워커도 끝난다.
  // 돌아오면 같은 attempt 로 워커를 다시 만들고, 새 워커는 브라우저 저장소에 넣어 둔 파일을 다시 읽는다.
  useEffect(() => {
    if (attempt === 0) return;
    const worker = new Worker(new URL("../tokenizer.worker.ts", import.meta.url), {
      type: "module",
    });
    worker.onmessage = (event: MessageEvent<TokenizerReply>) => {
      const reply = event.data;
      switch (reply.type) {
        case "progress":
          setStatus({ kind: "loading", loaded: reply.loaded, total: reply.total });
          break;
        case "preparing":
          setStatus({ kind: "preparing" });
          break;
        case "ready":
          setStatus({ kind: "ready" });
          break;
        case "load-error":
          setStatus({ kind: "error" });
          break;
        // 글을 고치는 사이에 늦게 온 답은 버리고, 마지막으로 보낸 글의 답만 보인다.
        case "result":
          if (reply.seq === seqRef.current) {
            setResult({ kind: "groups", groups: reply.groups, tokenCount: reply.tokenCount });
          }
          break;
        case "encode-error":
          if (reply.seq === seqRef.current) setResult({ kind: "error" });
          break;
      }
    };
    // 워커 파일을 못 불러오거나 워커 안에서 못 잡은 오류가 나면 받기 실패와 같게 다룬다.
    worker.onerror = () => setStatus({ kind: "error" });
    workerRef.current = worker;
    worker.postMessage({ type: "load" } satisfies TokenizerRequest);
    return () => {
      worker.terminate();
      workerRef.current = null;
    };
  }, [attempt]);

  // 준비가 끝나거나 글이 바뀌면 지금 글을 워커에 보낸다.
  useEffect(() => {
    if (status.kind !== "ready") return;
    seqRef.current += 1;
    workerRef.current?.postMessage({
      type: "encode",
      seq: seqRef.current,
      text,
    } satisfies TokenizerRequest);
  }, [status.kind, text]);

  function start() {
    setStatus({ kind: "loading", loaded: 0, total: TOKENIZER_JSON_BYTES });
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
      <div className="flex flex-col gap-1">
        <h2 className="font-medium">{t("playTitle")}</h2>
        <p className="text-sm text-muted-foreground">{t("playNote")}</p>
      </div>

      {status.kind === "idle" && (
        <div className="flex flex-col items-start gap-3">
          <p className="text-sm text-muted-foreground">
            {t("loadNote", { size: megabytes(TOKENIZER_JSON_BYTES) })}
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
          <p className="text-sm text-muted-foreground tabular-nums">
            {t("loading", { loaded: megabytes(status.loaded), total: megabytes(status.total) })}
          </p>
        </div>
      )}

      {status.kind === "preparing" && (
        <p role="status" className="text-sm text-muted-foreground">
          {t("preparing")}
        </p>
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
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-muted-foreground">{t("examplesLabel")}</span>
            {EXAMPLES.map((key) => (
              <Button
                key={key}
                variant="outline"
                size="sm"
                onClick={() => setText(t(`examples.${key}`))}
              >
                {t(`exampleLabels.${key}`)}
              </Button>
            ))}
          </div>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium">{t("inputLabel", { max: MAX_LENGTH })}</span>
            <textarea
              value={text}
              maxLength={MAX_LENGTH}
              rows={3}
              onChange={(event) => setText(event.target.value)}
              className="w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-2 text-base transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm dark:bg-input/30"
            />
          </label>
          <dl className="grid grid-cols-2 gap-3 sm:max-w-xs">
            <Stat label={t("statChars")} value={format.number(countCharacters(text))} />
            <Stat
              label={t("statTokens")}
              value={result?.kind === "groups" ? format.number(result.tokenCount) : "-"}
            />
          </dl>
          {result?.kind === "error" && (
            <p role="alert" className="text-sm">
              {t("encodeError")}
            </p>
          )}
          {result?.kind === "groups" &&
            (result.groups.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t("empty")}</p>
            ) : (
              <div className="flex flex-col gap-3">
                <TokenChips groups={result.groups} label={t("chipsLabel")} />
                <TokenLegend
                  groups={result.groups}
                  labels={{ split: t("kinds.split"), special: t("kinds.special") }}
                />
                <p className="text-xs text-muted-foreground">{t("markNote")}</p>
              </div>
            ))}
        </div>
      )}
    </section>
  );
}

// 글자 수, 조각 수 같은 큰 숫자 칸 하나.
function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col rounded-lg bg-muted px-3 py-2">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-2xl font-semibold tabular-nums">{value}</dd>
    </div>
  );
}

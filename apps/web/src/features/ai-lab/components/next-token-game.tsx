"use client";

import { useFormatter, useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { type TokenGroup, tokenGroups, tokenText } from "../token-pieces";
import { VisibleText } from "./token-chips";

// 미리 계산한 기록(next-token-demo.json)의 모양. scripts/gen-next-token-demo.mts 가 만든다.
// 후보는 확률이 높은 순서이고 첫 후보가 모델이 고른 조각이다. rest 는 후보 밖 조각들의 확률 합이다.
export type NextTokenCandidate = { id: number; token: string; added: boolean; p: number };
export type NextTokenStep = { candidates: NextTokenCandidate[]; rest: number };
export type NextTokenExample = {
  prompt: { text: string; ids: number[]; tokens: string[]; added: boolean[] };
  steps: NextTokenStep[];
};

// 예시 단추. 단추 이름은 messages 의 NextToken.exampleLabels 에 있고, 기록은 같은 이름으로 next-token-demo.json 에 있다.
const EXAMPLES = ["pattern", "hint", "story"] as const;
type ExampleKey = (typeof EXAMPLES)[number];

// 후보 앞 몇 개를 보기로 낼지.
const CHOICES = 4;

// 이보다 작은 확률은 0.0% 대신 "0.1% 미만"으로 적는다.
// SMALLEST, PERCENT 와 아래쪽 CandidateText, Bar, Tag 는 내 문장으로 해 보기(next-token-live.tsx)도 함께 쓴다.
export const SMALLEST = 0.001;
export const PERCENT = { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1 } as const;

// 조각 하나에 고른 답. pick 은 고른 후보의 자리(확률 순서)이고, skip 은 모르겠다며 답을 연 경우다.
type Answer = { kind: "pick"; index: number } | { kind: "skip" };

// 문장의 칸 하나. generated 는 모델이 이어 쓴 조각에서 시작하는 칸이다.
type SentenceChip = { group: TokenGroup; generated: boolean };

// 다음 조각 맞히기. 예시를 고르면 모델이 이어 쓴 기록을 한 조각씩 따라가며, 매번 모델이 붙일 조각을 보기에서 맞힌다.
// 기록은 서버가 지금 언어의 것만 넘긴다. 예시를 바꾸거나 처음부터 다시 하면 Round 의 key 가 바뀌어 상태가 비워진다.
export function NextTokenGame({ examples }: { examples: Record<ExampleKey, NextTokenExample> }) {
  const t = useTranslations("NextToken");
  const [example, setExample] = useState<ExampleKey>("pattern");
  const [round, setRound] = useState(0);

  return (
    <section className="card-surface flex flex-col gap-4 p-4">
      <div className="flex flex-col gap-1">
        <h2 className="font-medium">{t("gameTitle")}</h2>
        <p className="text-sm text-muted-foreground">{t("note")}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm text-muted-foreground">{t("examplesLabel")}</span>
        {EXAMPLES.map((key) => (
          <Button
            key={key}
            variant={key === example ? "default" : "outline"}
            size="sm"
            aria-pressed={key === example}
            onClick={() => setExample(key)}
          >
            {t(`exampleLabels.${key}`)}
          </Button>
        ))}
      </div>
      <Round
        key={`${example}-${round}`}
        data={examples[example]}
        onRestart={() => setRound((current) => current + 1)}
      />
    </section>
  );
}

// 예시 하나를 처음부터 끝까지 따라가는 판. step 은 지금 맞힐 조각의 자리이고, answers 는 답을 연 조각마다 고른 답이다.
// 지금 조각의 답이 answers 에 있으면 답을 연 상태라서, 보기 대신 확률 막대를 보이고 문장에 모델이 고른 조각을 붙인다.
function Round({ data, onRestart }: { data: NextTokenExample; onRestart: () => void }) {
  const t = useTranslations("NextToken");
  const format = useFormatter();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>([]);

  const current = data.steps[step];
  const answer = answers.at(step);
  const choices = choiceOrder(current, step);
  const chips = sentenceChips(data, answer === undefined ? step : step + 1);
  const correct = answers.filter((item, index) => isCorrect(data.steps[index], item)).length;
  const shown = answer === undefined ? choices.map(({ candidate }) => candidate) : current.candidates;
  const hasPartial = shown.some((candidate) => tokenText(candidate.token, candidate.added).partial);

  function percent(value: number): string {
    if (value < SMALLEST) return t("under", { value: format.number(SMALLEST, PERCENT) });
    return format.number(value, PERCENT);
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 text-sm text-muted-foreground tabular-nums">
        <span>{t("progress", { current: step + 1, total: data.steps.length })}</span>
        <span>{t("score", { correct, count: answers.length })}</span>
      </div>

      <div className="flex flex-col gap-2">
        <ul aria-label={t("sentenceLabel")} className="flex flex-wrap gap-1">
          {chips.map(({ group, generated }, index) => (
            <li
              key={index}
              className={cn(
                "rounded-md border-2 px-1.5 py-0.5 text-sm",
                generated ? "border-primary bg-primary/10" : "border-transparent bg-muted",
              )}
            >
              <VisibleText text={group.text} />
            </li>
          ))}
          {answer === undefined && (
            <li className="rounded-md border-2 border-dashed border-muted-foreground px-1.5 py-0.5 text-sm text-muted-foreground">
              <span aria-hidden="true">?</span>
              <span className="sr-only">{t("unknown")}</span>
            </li>
          )}
        </ul>
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <span
            aria-hidden="true"
            className="size-3.5 shrink-0 rounded-sm border-2 border-primary bg-primary/10"
          />
          {t("generatedLegend")}
        </p>
      </div>

      <div className="flex flex-col gap-3">
        {/* 물음과 맞혔는지 알림이 같은 자리를 쓴다. 이 줄은 늘 화면에 있어서, 글이 바뀌면 화면 읽기 프로그램이 읽어 준다. */}
        <p role="status" className="text-sm font-medium">
          {t(answer === undefined ? "question" : feedbackKey(current, answer))}
        </p>
        {answer === undefined ? (
          <div role="group" aria-label={t("choicesLabel")} className="flex flex-wrap gap-2">
            {choices.map(({ candidate, index }, position) => (
              <Button
                key={candidate.id}
                variant="outline"
                className="min-w-12"
                // 다음 조각으로 넘어가면 누른 단추가 사라지므로 첫 보기로 초점을 옮긴다. 첫 조각에서는 화면을 열 때 초점을 뺏지 않는다.
                autoFocus={step > 0 && position === 0}
                onClick={() => setAnswers([...answers, { kind: "pick", index }])}
              >
                <CandidateText candidate={candidate} />
              </Button>
            ))}
            <Button variant="ghost" onClick={() => setAnswers([...answers, { kind: "skip" }])}>
              {t("skip")}
            </Button>
          </div>
        ) : (
          <>
            <div className="flex flex-col gap-3">
              <h3 className="text-sm font-medium">{t("barsLabel")}</h3>
              <ul className="flex flex-col gap-3">
                {current.candidates.map((candidate, index) => (
                  <li key={candidate.id} className="flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-3 text-sm">
                      <span className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-md bg-muted px-1.5 py-0.5">
                          <CandidateText candidate={candidate} />
                        </span>
                        {index === 0 && <Tag>{t("modelPick")}</Tag>}
                        {answer.kind === "pick" && answer.index === index && (
                          <Tag>{t("myPick")}</Tag>
                        )}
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
                    <span>{t("rest")}</span>
                    <span className="text-muted-foreground tabular-nums">
                      {percent(current.rest)}
                    </span>
                  </div>
                  <Bar value={current.rest} className="bg-muted-foreground" />
                </li>
              </ul>
              <p className="text-xs text-muted-foreground">{t("barsNote")}</p>
            </div>
            {/* 누른 단추가 사라지므로 새로 나온 단추로 초점을 옮긴다. */}
            {step === data.steps.length - 1 ? (
              <div className="flex flex-col items-start gap-3">
                <p className="text-sm">{t("done", { count: answers.length, correct })}</p>
                <Button autoFocus onClick={onRestart}>
                  {t("restart")}
                </Button>
              </div>
            ) : (
              <Button autoFocus className="self-start" onClick={() => setStep(step + 1)}>
                {t("next")}
              </Button>
            )}
          </>
        )}
      </div>

      <div className="flex flex-col gap-1 text-xs text-muted-foreground">
        {hasPartial && <p>{t("partialNote")}</p>}
        <p>{t("markNote")}</p>
      </div>
    </div>
  );
}

// 후보 조각의 글자. 글자 일부만 든 조각은 대체 문자(U+FFFD)로 보이므로 "글자 일부" 표시를 붙인다.
export function CandidateText({ candidate }: { candidate: NextTokenCandidate }) {
  const t = useTranslations("NextToken");
  const { text, partial } = tokenText(candidate.token, candidate.added);
  return (
    <>
      <VisibleText text={text} />
      {partial && <span className="ml-1 text-xs text-muted-foreground">({t("partial")})</span>}
    </>
  );
}

// 확률 막대 하나. 0 에서 100% 까지를 막대 전체 길이로 두어, 단계끼리도 길이로 견줄 수 있다.
// 숫자는 옆에 글로 적으므로 막대는 화면 읽기 프로그램에서 숨긴다.
export function Bar({ value, className }: { value: number; className: string }) {
  return (
    <div aria-hidden="true" className="h-2 rounded-full bg-muted">
      <div className={cn("h-full rounded-full", className)} style={{ width: `${value * 100}%` }} />
    </div>
  );
}

// 후보 옆에 붙는 작은 표시(AI 선택, 내 선택).
export function Tag({ children }: { children: string }) {
  return (
    <span className="rounded-full border border-primary px-2 text-xs text-primary">{children}</span>
  );
}

// 고른 후보의 확률이 첫 후보(모델이 고른 조각)와 같으면 맞힌 것으로 본다. 확률이 같은 후보가 둘이면 둘 다 맞다.
function isCorrect(step: NextTokenStep, answer: Answer): boolean {
  return answer.kind === "pick" && step.candidates[answer.index].p === step.candidates[0].p;
}

function feedbackKey(step: NextTokenStep, answer: Answer): "correct" | "wrong" | "skipped" {
  if (answer.kind === "skip") return "skipped";
  return isCorrect(step, answer) ? "correct" : "wrong";
}

// 보기 순서. 후보 앞 CHOICES 개를 조각 번호와 단계 번호로 만든 값의 순서로 섞는다.
// Math.random 을 쓰면 서버가 그린 첫 화면과 브라우저가 다시 그린 화면의 순서가 달라지므로, 늘 같은 값이 나오는 방식으로 섞는다.
// index 는 확률 순서의 자리라서 index 0 이 정답이다.
function choiceOrder(step: NextTokenStep, stepIndex: number) {
  return step.candidates
    .slice(0, CHOICES)
    .map((candidate, index) => ({ candidate, index }))
    .sort((a, b) => scramble(a.candidate.id, stepIndex) - scramble(b.candidate.id, stepIndex));
}

// 정수 두 개를 고르게 흩어진 32비트 값 하나로 바꾼다(정수 해시의 섞기 단계).
function scramble(id: number, stepIndex: number): number {
  let x = id + Math.imul(stepIndex, 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 16), 0x45d9f3b);
  x = Math.imul(x ^ (x >>> 16), 0x45d9f3b);
  return (x ^ (x >>> 16)) >>> 0;
}

// 문장 칸 목록. 처음 문장 뒤에 모델이 고른 조각 pickCount 개를 붙여 칸으로 묶고,
// 붙인 조각에서 시작하는 칸은 generated 로 표시한다.
function sentenceChips(data: NextTokenExample, pickCount: number): SentenceChip[] {
  const picks = data.steps.slice(0, pickCount).map((step) => step.candidates[0]);
  const groups = tokenGroups(
    [...data.prompt.tokens, ...picks.map((pick) => pick.token)],
    [...data.prompt.ids, ...picks.map((pick) => pick.id)],
    [...data.prompt.added, ...picks.map((pick) => pick.added)],
  );
  const chips: SentenceChip[] = [];
  let start = 0;
  for (const group of groups) {
    chips.push({ group, generated: start >= data.prompt.ids.length });
    start += group.ids.length;
  }
  return chips;
}

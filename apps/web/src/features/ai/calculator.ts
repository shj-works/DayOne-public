// AI 비용 계산기의 규칙. 직업별 하루 사용량 추정값, 입력칸마다 받을 수 있는 범위, 한 달 비용 계산을 둔다.
// 계산기 화면(components/cost-calculator)이 브라우저에서 부르므로 DB 와 서버에 묶이지 않는 함수만 둔다.

import type { Plan } from "./plans";

// 직업 버튼과 그 순서. 고른 직업은 주소에 ?job=developer 처럼 남고, 기본 직업이면 주소에서 빠진다.
// 이름은 messages 네 언어의 AiCalculator.jobs 에 있다. ko.json 에 빠지면 타입 검사에서 걸린다.
export const JOBS = ["office", "developer", "student", "writer", "light"] as const;

export type Job = (typeof JOBS)[number];

export const DEFAULT_JOB: Job = "office";

// 하루 사용량. 하루에 보내는 요청 수와, 요청 하나에 들어가는 입력 토큰과 돌아오는 출력 토큰이다.
export type Usage = { requests: number; inputTokens: number; outputTokens: number };

// 직업별 하루 사용량 추정값. 잰 값이 아니라 대략의 가정이므로 화면에 추정이라고 적고, 사용자가 칸에서 고친다.
export const JOB_USAGE: Record<Job, Usage> = {
  office: { requests: 20, inputTokens: 2000, outputTokens: 500 },
  developer: { requests: 60, inputTokens: 6000, outputTokens: 1000 },
  student: { requests: 15, inputTokens: 1500, outputTokens: 600 },
  writer: { requests: 30, inputTokens: 3000, outputTokens: 1500 },
  light: { requests: 5, inputTokens: 500, outputTokens: 400 },
};

// 한 달에 AI 를 쓰는 날 수의 기본값(주 5일 기준).
export const DEFAULT_WORK_DAYS = 22;

// 입력칸 하나가 받을 수 있는 가장 작은 값과 가장 큰 값.
export type Limit = { min: number; max: number };

// 입력칸마다 받을 수 있는 범위. 주소를 손으로 고쳐 넣은 값도 이 범위로 맞춘다.
export const LIMITS = {
  requests: { min: 0, max: 10_000 },
  inputTokens: { min: 0, max: 2_000_000 },
  outputTokens: { min: 0, max: 200_000 },
  days: { min: 0, max: 31 },
  pay: { min: 0, max: 1_000_000_000_000 },
} satisfies Record<string, Limit>;

// 값을 범위 안으로 맞춘다.
export function clampTo(limit: Limit, value: number): number {
  return Math.min(limit.max, Math.max(limit.min, value));
}

// 입력칸 글자를 값으로 바꾼다. 비우면 null 이고(기본값으로 돌아간다), 숫자는 반올림해 범위 안으로 맞춘다.
export function parseField(text: string, limit: Limit): number | null {
  const value = Number(text);
  if (text.trim() === "" || Number.isNaN(value)) return null;
  return clampTo(limit, Math.round(value));
}

// 주소에서 읽은 값. null 은 주소에 그 값이 없다는 뜻이다. job 과 days 는 없으면 기본값이 들어온다.
export type CalculatorQuery = {
  job: Job;
  requests: number | null;
  input: number | null;
  output: number | null;
  days: number;
  pay: number | null;
};

// 계산에 쓰는 값. pay 는 월 실수령액이고, 넣지 않았으면 null 이다.
export type CalculatorInputs = { usage: Usage; days: number; pay: number | null };

// 주소 값을 계산에 쓸 값으로 바꾼다. 하루 사용량에서 주소에 없는 칸은 고른 직업의 추정값을 쓴다.
export function resolveInputs(query: CalculatorQuery): CalculatorInputs {
  const preset = JOB_USAGE[query.job];
  return {
    usage: {
      requests: clampTo(LIMITS.requests, query.requests ?? preset.requests),
      inputTokens: clampTo(LIMITS.inputTokens, query.input ?? preset.inputTokens),
      outputTokens: clampTo(LIMITS.outputTokens, query.output ?? preset.outputTokens),
    },
    days: clampTo(LIMITS.days, query.days),
    pay: query.pay === null ? null : clampTo(LIMITS.pay, query.pay),
  };
}

// 계산기에 올리는 모델 하나. 가격은 100만 토큰당 미국 달러이며, 입력과 출력 가격이 모두 있는 모델만 올린다.
export type CalculatorModel = {
  key: string;
  label: string;
  provider: string;
  input: number;
  output: number;
};

// 한 달 토큰 수.
export type MonthlyTokens = { input: number; output: number };

export function monthlyTokens(usage: Usage, days: number): MonthlyTokens {
  const requests = days * usage.requests;
  return { input: requests * usage.inputTokens, output: requests * usage.outputTokens };
}

// 모델 하나의 한 달 비용 줄. usd 는 미국 달러 금액이고, ratio 는 가장 비싼 모델 대비(0~1)라 막대 길이에 쓴다.
export type CostRow = { model: CalculatorModel; usd: number; ratio: number };

// 모델마다 한 달 비용을 구해 싼 순서로 늘어놓는다. 비용이 같으면 받은 순서(회사 순서)를 지킨다.
// 캐시 할인은 넣지 않는다. 모든 비용이 0 이면(사용 일수 0 등) 막대도 모두 0 이다.
export function costRows(models: readonly CalculatorModel[], tokens: MonthlyTokens): CostRow[] {
  return rankByUsd(
    models.map((model) => ({
      model,
      usd: (tokens.input * model.input + tokens.output * model.output) / 1_000_000,
    })),
  );
}

// 요금제 하나의 한 달 요금 줄. usd 와 ratio 는 CostRow 와 같은 뜻이다.
export type PlanRow = { plan: Plan; usd: number; ratio: number };

// 요금제를 한 달 요금이 싼 순서로 늘어놓는다. 요금은 사용량과 상관없이 정해져 있다.
export function planRows(plans: readonly Plan[]): PlanRow[] {
  return rankByUsd(plans.map((plan) => ({ plan, usd: plan.usd })));
}

// 금액 목록에 가장 비싼 것 대비 비율(0~1)을 붙여 싼 순서로 늘어놓는다.
// 금액이 같으면 받은 순서를 지키고(안정 정렬), 모든 금액이 0 이면 비율도 모두 0 이다.
function rankByUsd<T extends { usd: number }>(items: readonly T[]): (T & { ratio: number })[] {
  const max = Math.max(0, ...items.map((item) => item.usd));
  return items
    .map((item) => ({ ...item, ratio: max > 0 ? item.usd / max : 0 }))
    .sort((a, b) => a.usd - b.usd);
}

// 금액이 월 실수령액의 얼마인지(0.01 이면 1%). 실수령액을 넣지 않았거나 0 이면 null 이다.
export function payShare(amount: number, pay: number | null): number | null {
  return pay === null || pay <= 0 ? null : amount / pay;
}

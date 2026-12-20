// 작업 목록. 같은 데이터를 다루는 작업은 jobs/ 아래 한 파일에 두고(예: fx.ts 에 매일 작업과 지난 기간 작업), 여기에 한 줄 더한다.
import type { CollectorJob } from "@dayone/db/queries/collector";
import type { Backfill } from "../backfill.ts";
import type { Job } from "../run-job.ts";
import { aiUsageJob } from "./ai-usage.ts";
import { aiJob } from "./ai.ts";
import { fxBackfill, fxJob } from "./fx.ts";
import { oilBackfill, oilJob } from "./oil.ts";

// 매일 작업. 작업 이름 없이 실행하면(GitHub Actions) 이 작업들만 돈다.
export const DAILY_JOBS = {
  ai: aiJob,
  "ai-usage": aiUsageJob,
  fx: fxJob,
  oil: oilJob,
} satisfies Partial<Record<CollectorJob, Job>>;

// 지난 기간 작업. 작업 이름을 줄 때만 돈다.
export const BACKFILLS = {
  "fx-backfill": fxBackfill,
  "oil-backfill": oilBackfill,
} satisfies Partial<Record<CollectorJob, Backfill>>;

export type DailyJobName = keyof typeof DAILY_JOBS;
export type BackfillName = keyof typeof BACKFILLS;

export function isDailyJobName(name: string): name is DailyJobName {
  return Object.hasOwn(DAILY_JOBS, name);
}

export function isBackfillName(name: string): name is BackfillName {
  return Object.hasOwn(BACKFILLS, name);
}

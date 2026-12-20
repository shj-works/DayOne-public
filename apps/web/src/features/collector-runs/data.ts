import "server-only";
import type { CollectorJob } from "@dayone/db/queries/collector";
import { findLastSucceededAt } from "@dayone/db/queries/collector";
import { cacheLife, cacheTag } from "next/cache";
import { getDb } from "@/lib/db";

// 꼬리말에 마지막 수집 시각을 보여 주는 작업. 이름은 messages 네 언어의 SiteFooter.jobs 에 있다.
// 지난 기간 채우기(fx-backfill, oil-backfill)는 매일 수집과 상관없으므로 보이지 않는다.
export const SHOWN_JOBS = ["fx", "oil", "ai", "ai-usage"] as const satisfies readonly CollectorJob[];

export type ShownJob = (typeof SHOWN_JOBS)[number];

// 작업별 마지막 성공 시각(ISO 문자열). 성공한 적이 없는 작업은 빠진다.
// 캐시에 담는 값이라 Date 대신 글자로 돌려준다. 캐시 주기와 태그는 features/indicators/data.ts 와 같은 이유다.
export async function getLastCollectedAt(): Promise<Partial<Record<ShownJob, string>>> {
  "use cache";
  cacheLife("hours");
  cacheTag("collector-runs");

  const rows = await findLastSucceededAt(getDb(), [...SHOWN_JOBS]);
  const result: Partial<Record<ShownJob, string>> = {};
  for (const job of SHOWN_JOBS) {
    const finishedAt = rows.find((row) => row.job === job)?.finishedAt;
    if (finishedAt) result[job] = finishedAt.toISOString();
  }
  return result;
}

import { and, eq, inArray, max, ne, sql } from "drizzle-orm";
import type { Db, Tx } from "../client.ts";
import type { COLLECTOR_JOBS } from "../schema/collector.ts";
import { tbCollectorRuns } from "../schema/collector.ts";

// 수집 작업 이름. 목록은 schema/collector.ts 의 COLLECTOR_JOBS 에 있다.
export type CollectorJob = (typeof COLLECTOR_JOBS)[number];

// 작업.슬롯의 실행을 맡는다. 맡은 실행 ID 를 돌려주고, 이미 성공한 슬롯이면 null 을 돌려준다.
// 처음이면 새 행을 넣고, 실패했거나 running 으로 남은 행이면 시도 횟수를 올리고 기록을 비운 뒤 다시 맡는다.
export async function claimRun(db: Db, job: CollectorJob, slotAt: Date): Promise<number | null> {
  const rows = await db
    .insert(tbCollectorRuns)
    .values({ job, slotAt, status: "running", startedAt: sql`now()` })
    .onConflictDoUpdate({
      target: [tbCollectorRuns.job, tbCollectorRuns.slotAt],
      set: {
        status: "running",
        attempt: sql`${tbCollectorRuns.attempt} + 1`,
        apiCalls: 0,
        startedAt: sql`now()`,
        finishedAt: null,
        error: null,
      },
      // 이미 성공한 행은 건드리지 않는다. 이때는 돌려받는 행이 없다.
      setWhere: ne(tbCollectorRuns.status, "succeeded"),
    })
    .returning({ id: tbCollectorRuns.id });
  return rows[0]?.id ?? null;
}

// 성공 표시. 작업 데이터 저장과 같은 트랜잭션에서 부른다.
export async function markRunSucceeded(tx: Tx, runId: number, apiCalls: number): Promise<void> {
  await tx
    .update(tbCollectorRuns)
    .set({ status: "succeeded", apiCalls, finishedAt: sql`now()` })
    .where(eq(tbCollectorRuns.id, runId));
}

// 실패 표시. 작업 트랜잭션은 이미 되돌려졌으므로 트랜잭션 밖에서 부른다.
export async function markRunFailed(
  db: Db,
  runId: number,
  apiCalls: number,
  error: string,
): Promise<void> {
  await db
    .update(tbCollectorRuns)
    .set({ status: "failed", apiCalls, finishedAt: sql`now()`, error })
    .where(eq(tbCollectorRuns.id, runId));
}

// 작업이 성공한 슬롯 목록. 지난 기간 작업이 이미 채운 구간을 건너뛸 때 쓴다.
export async function findSucceededSlots(db: Db, job: CollectorJob): Promise<Date[]> {
  const rows = await db
    .select({ slotAt: tbCollectorRuns.slotAt })
    .from(tbCollectorRuns)
    .where(and(eq(tbCollectorRuns.job, job), eq(tbCollectorRuns.status, "succeeded")));
  return rows.map((row) => row.slotAt);
}

// 작업마다 마지막으로 성공을 마친 시각. 웹 화면 아래의 마지막 수집 시각에 쓴다.
// 성공한 적이 없는 작업은 빠진다.
export async function findLastSucceededAt(
  db: Db,
  jobs: CollectorJob[],
): Promise<{ job: CollectorJob; finishedAt: Date | null }[]> {
  return db
    .select({ job: tbCollectorRuns.job, finishedAt: max(tbCollectorRuns.finishedAt) })
    .from(tbCollectorRuns)
    .where(and(inArray(tbCollectorRuns.job, jobs), eq(tbCollectorRuns.status, "succeeded")))
    .groupBy(tbCollectorRuns.job);
}

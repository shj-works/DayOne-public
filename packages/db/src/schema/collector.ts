import { inArray } from "drizzle-orm";
import {
  check,
  integer,
  primaryKey,
  smallint,
  snakeCase,
  text,
  timestamp,
  unique,
} from "drizzle-orm/pg-core";
import { auditColumns } from "./audit-columns.ts";

// 수집 작업 종류. fx 는 환율, oil 은 유가, ai 는 AI 모델 가격, ai-usage 는 AI 모델 사용량 순위이고 넷 다 하루 1회다.
// fx-backfill 과 oil-backfill 은 환율과 유가의 지난 기간을 채우는 작업이라 필요할 때 손으로 돌린다.
export const COLLECTOR_JOBS = ["fx", "oil", "ai", "ai-usage", "fx-backfill", "oil-backfill"] as const;

// 수집 실행 상태.
export const COLLECTOR_RUN_STATUSES = ["running", "succeeded", "failed"] as const;

// 수집 실행 기록. 작업별 슬롯당 1행.
export const tbCollectorRuns = snakeCase.table(
  "tb_collector_runs",
  {
    id: integer().generatedAlwaysAsIdentity(),
    job: text({ enum: COLLECTOR_JOBS }).notNull(),
    slotAt: timestamp({ withTimezone: true }).notNull(),
    status: text({ enum: COLLECTOR_RUN_STATUSES }).notNull(),
    attempt: smallint().default(1).notNull(),
    apiCalls: integer().default(0).notNull(),
    startedAt: timestamp({ withTimezone: true }).notNull(),
    finishedAt: timestamp({ withTimezone: true }),
    error: text(),
    ...auditColumns(),
  },
  (t) => [
    primaryKey({ name: "tb_collector_runs_pk", columns: [t.id] }),
    unique("tb_collector_runs_job_slot_at_uk").on(t.job, t.slotAt),
    check("tb_collector_runs_job_ck", inArray(t.job, COLLECTOR_JOBS)),
    check("tb_collector_runs_status_ck", inArray(t.status, COLLECTOR_RUN_STATUSES)),
  ],
);

import { sql } from "drizzle-orm";
import {
  bigint,
  check,
  date,
  foreignKey,
  integer,
  numeric,
  primaryKey,
  snakeCase,
  text,
  timestamp,
  unique,
} from "drizzle-orm/pg-core";
import { auditColumns } from "./audit-columns.ts";
import { tbCollectorRuns } from "./collector.ts";

// AI 모델. LiteLLM 가격 파일(model_prices_and_context_window.json)의 항목 하나가 1행이다.
// 제공사와 모드는 LiteLLM 이 새 값을 계속 더하므로 CHECK 를 두지 않는다. 새 값이 나와도 수집이 실패하지 않게 하려는 것이다.
export const tbAiModels = snakeCase.table(
  "tb_ai_models",
  {
    id: integer().generatedAlwaysAsIdentity(),
    modelKey: text().notNull(),
    provider: text(),
    mode: text(),
    maxInputTokens: integer(),
    maxOutputTokens: integer(),
    deprecationDate: date(),
    firstSeenAt: timestamp({ withTimezone: true }).notNull(),
    lastSeenAt: timestamp({ withTimezone: true }).notNull(),
    ...auditColumns(),
  },
  (t) => [
    primaryKey({ name: "tb_ai_models_pk", columns: [t.id] }),
    unique("tb_ai_models_model_key_uk").on(t.modelKey),
  ],
);

// AI 모델 토큰 가격 변경 이력. 직전 행과 가격이 하나라도 다를 때만 1행을 더한다.
// 값은 LiteLLM 원본 그대로 토큰 1개당 미국 달러다. 100만 토큰당 가격은 조회할 때 numeric 으로 곱해 부동소수 오차를 피한다.
export const tbAiModelPrices = snakeCase.table(
  "tb_ai_model_prices",
  {
    modelId: integer().notNull(),
    slotAt: timestamp({ withTimezone: true }).notNull(),
    runId: integer().notNull(),
    inputUsdPerToken: numeric(),
    outputUsdPerToken: numeric(),
    cacheReadUsdPerToken: numeric(),
    cacheWriteUsdPerToken: numeric(),
    ...auditColumns(),
  },
  (t) => [
    primaryKey({ name: "tb_ai_model_prices_pk", columns: [t.modelId, t.slotAt] }),
    foreignKey({
      name: "tb_ai_model_prices_model_id_fk",
      columns: [t.modelId],
      foreignColumns: [tbAiModels.id],
    }),
    foreignKey({
      name: "tb_ai_model_prices_run_id_fk",
      columns: [t.runId],
      foreignColumns: [tbCollectorRuns.id],
    }),
    check("tb_ai_model_prices_input_usd_per_token_ck", sql`${t.inputUsdPerToken} >= 0`),
    check("tb_ai_model_prices_output_usd_per_token_ck", sql`${t.outputUsdPerToken} >= 0`),
    check("tb_ai_model_prices_cache_read_usd_per_token_ck", sql`${t.cacheReadUsdPerToken} >= 0`),
    check("tb_ai_model_prices_cache_write_usd_per_token_ck", sql`${t.cacheWriteUsdPerToken} >= 0`),
  ],
);

// AI 모델 일별 사용량. OpenRouter 순위 데이터(rankings-daily, CC BY 4.0)의 한 행이 1행이다.
// OpenRouter 는 날마다 토큰 수 상위 50개 모델과, 나머지를 합친 other 를 준다.
// 받은 이름 그대로 두고, 무료 모델(:free) 거르기와 날짜 꼬리만 다른 이름 묶기는 화면이 한다.
// 모델 이름 체계가 LiteLLM(tb_ai_models)과 달라 FK 를 두지 않는다. 두 표는 화면에서 이름 규칙으로 잇는다.
// 토큰 수는 하루 수십조까지 나와 integer 범위를 넘으므로 bigint 다. 원본이 문자열이라 문자열 그대로 주고받는다.
export const tbAiModelDailyTokens = snakeCase.table(
  "tb_ai_model_daily_tokens",
  {
    usageDate: date().notNull(),
    modelSlug: text().notNull(),
    totalTokens: bigint({ mode: "string" }).notNull(),
    runId: integer().notNull(),
    ...auditColumns(),
  },
  (t) => [
    primaryKey({ name: "tb_ai_model_daily_tokens_pk", columns: [t.usageDate, t.modelSlug] }),
    foreignKey({
      name: "tb_ai_model_daily_tokens_run_id_fk",
      columns: [t.runId],
      foreignColumns: [tbCollectorRuns.id],
    }),
    check("tb_ai_model_daily_tokens_total_tokens_ck", sql`${t.totalTokens} >= 0`),
  ],
);

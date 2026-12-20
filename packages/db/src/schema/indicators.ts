import { inArray, sql } from "drizzle-orm";
import {
  check,
  date,
  foreignKey,
  integer,
  numeric,
  primaryKey,
  snakeCase,
  text,
  unique,
} from "drizzle-orm/pg-core";
import { auditColumns } from "./audit-columns.ts";
import { tbCollectorRuns } from "./collector.ts";

// 지표 분류. fx 는 환율, oil 은 유가.
export const INDICATOR_CATEGORIES = ["fx", "oil"] as const;

// 지표 출처. koreaexim 은 한국수출입은행 환율 API, eia 는 미국 에너지정보청 API.
export const INDICATOR_SOURCES = ["koreaexim", "eia"] as const;

// 대시보드에 보여 줄 경제 지표. 표시 이름과 단위는 화면 번역 파일에서 code 로 찾는다.
export const tbIndicators = snakeCase.table(
  "tb_indicators",
  {
    id: integer().generatedAlwaysAsIdentity(),
    code: text().notNull(),
    category: text({ enum: INDICATOR_CATEGORIES }).notNull(),
    source: text({ enum: INDICATOR_SOURCES }).notNull(),
    sourceKey: text().notNull(),
    currency: text().notNull(),
    ...auditColumns(),
  },
  (t) => [
    primaryKey({ name: "tb_indicators_pk", columns: [t.id] }),
    unique("tb_indicators_code_uk").on(t.code),
    unique("tb_indicators_source_source_key_uk").on(t.source, t.sourceKey),
    check("tb_indicators_code_ck", sql`${t.code} ~ '^[a-z0-9]+(-[a-z0-9]+)*$'`),
    check("tb_indicators_category_ck", inArray(t.category, INDICATOR_CATEGORIES)),
    check("tb_indicators_source_ck", inArray(t.source, INDICATOR_SOURCES)),
    check("tb_indicators_currency_ck", sql`${t.currency} ~ '^[A-Z]{3}$'`),
  ],
);

// 지표의 날짜별 값. 출처 기준일 하루에 1행이고, 출처가 값을 고치면 덮어쓴다.
// 값에 양수 CHECK 를 두지 않는다. WTI 는 2020-04-20 에 음수로 마감한 적이 있다.
export const tbIndicatorDailyValues = snakeCase.table(
  "tb_indicator_daily_values",
  {
    indicatorId: integer().notNull(),
    valueDate: date().notNull(),
    value: numeric().notNull(),
    runId: integer().notNull(),
    ...auditColumns(),
  },
  (t) => [
    primaryKey({ name: "tb_indicator_daily_values_pk", columns: [t.indicatorId, t.valueDate] }),
    foreignKey({
      name: "tb_indicator_daily_values_indicator_id_fk",
      columns: [t.indicatorId],
      foreignColumns: [tbIndicators.id],
    }),
    foreignKey({
      name: "tb_indicator_daily_values_run_id_fk",
      columns: [t.runId],
      foreignColumns: [tbCollectorRuns.id],
    }),
  ],
);

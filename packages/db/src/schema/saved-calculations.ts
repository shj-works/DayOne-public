import { inArray, sql } from "drizzle-orm";
import {
  check,
  foreignKey,
  integer,
  primaryKey,
  snakeCase,
  text,
  unique,
} from "drizzle-orm/pg-core";
import { auditColumns } from "./audit-columns.ts";
import { tbUsers } from "./auth.ts";

// 저장할 수 있는 계산기. ai-cost 는 AI 비용 계산기(/ai/calculator), fx 는 환율 계산기(/converter)다.
export const SAVED_CALCULATORS = ["ai-cost", "fx"] as const;

// 이름과 주소 문자열의 최대 글자 수. 표의 검사 제약과 저장 API 의 입력 검사가 함께 쓴다.
// 주소 문자열은 지금 AI 비용 계산기 값 6개, 환율 계산기 값 2개라 200자를 넘기 어렵고, 값이 늘 것을 생각해 넉넉히 잡는다.
export const SAVED_NAME_MAX_LENGTH = 50;
export const SAVED_QUERY_MAX_LENGTH = 500;

// 회원이 저장한 계산. 계산기 입력값에 이름을 붙여 저장하면 1행이 생기고, 회원이 지워지면 함께 지워진다.
// query 는 계산기 주소의 ? 뒤 문자열 그대로이고(? 는 빼고), 불러올 때 계산기 주소 뒤에 붙인다. 값 검사는 계산기(nuqs)가 한다.
// 같은 계산기 안에서는 이름이 겹치지 않는다. 목록은 회원과 계산기로 찾으므로 이 유일 제약의 인덱스를 함께 쓴다.
export const tbSavedCalculations = snakeCase.table(
  "tb_saved_calculations",
  {
    id: integer().generatedAlwaysAsIdentity(),
    userId: text().notNull(),
    calculator: text({ enum: SAVED_CALCULATORS }).notNull(),
    name: text().notNull(),
    query: text().notNull(),
    ...auditColumns(),
  },
  (t) => [
    primaryKey({ name: "tb_saved_calculations_pk", columns: [t.id] }),
    unique("tb_saved_calculations_user_id_calculator_name_uk").on(t.userId, t.calculator, t.name),
    foreignKey({
      name: "tb_saved_calculations_user_id_fk",
      columns: [t.userId],
      foreignColumns: [tbUsers.id],
    }).onDelete("cascade"),
    check("tb_saved_calculations_calculator_ck", inArray(t.calculator, SAVED_CALCULATORS)),
    check(
      "tb_saved_calculations_name_ck",
      sql`char_length(${t.name}) BETWEEN 1 AND ${sql.raw(String(SAVED_NAME_MAX_LENGTH))}`,
    ),
    check(
      "tb_saved_calculations_query_ck",
      sql`char_length(${t.query}) <= ${sql.raw(String(SAVED_QUERY_MAX_LENGTH))}`,
    ),
  ],
);

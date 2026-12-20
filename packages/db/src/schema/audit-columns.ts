import { sql } from "drizzle-orm";
import { text, timestamp } from "drizzle-orm/pg-core";

// 감사 컬럼 4개. tb_price_observations 를 뺀 모든 테이블 끝에 붙인다.
// 트리거를 쓰지 않으므로 수정 시각과 수정 주체는 Drizzle 의 update 가 채운다.
// DBeaver 에서 직접 UPDATE 할 때는 updated_at, updated_by 를 함께 써야 한다.
// 컬럼 빌더는 내부 설정을 직접 고쳐 쓰는 객체라 테이블끼리 공유하지 않도록 함수로 만든다.
export function auditColumns() {
  return {
    createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
    createdBy: text().default(sql`CURRENT_USER`).notNull(),
    updatedAt: timestamp({ withTimezone: true })
      .defaultNow()
      .notNull()
      .$onUpdate(() => sql`now()`),
    updatedBy: text()
      .default(sql`CURRENT_USER`)
      .notNull()
      .$onUpdate(() => sql`CURRENT_USER`),
  };
}

import { sql } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import type { AnyPgColumn } from "drizzle-orm/pg-core";

// queries 파일들이 함께 쓰는 INSERT ... ON CONFLICT 도우미. package.json exports 에 없으므로 패키지 밖에서는 못 쓴다.

// ON CONFLICT DO UPDATE 에서 새로 넣으려던 값을 가리킨다.
// 컬럼을 sql 에 그대로 넣으면 "테이블"."컬럼" 으로 찍히므로 컬럼 이름만 꺼내 쓴다.
export function excluded(column: AnyPgColumn): SQL {
  return sql`excluded.${sql.identifier(column.name)}`;
}

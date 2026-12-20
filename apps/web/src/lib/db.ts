import "server-only";
import type { Db } from "@dayone/db/client";
import { createDb } from "@dayone/db/client";

// 웹이 쓰는 DB 연결. 역할 dayone_web 의 주소를 DATABASE_URL 로 받는다(apps/web/.env.example 참고). 지표 표는 읽기만 하고 로그인 표와 저장한 계산 표는 읽고 쓴다.
// 처음 쓸 때 한 번 만들고 다시 쓴다. 주소가 없으면 어디를 고칠지 알려 주고 멈춘다.
let db: Db | undefined;

export function getDb(): Db {
  if (db === undefined) {
    const url = process.env.DATABASE_URL;
    if (!url) {
      throw new Error("DATABASE_URL 이 없습니다. apps/web/.env.local 을 확인하세요.");
    }
    db = createDb(url);
  }
  return db;
}

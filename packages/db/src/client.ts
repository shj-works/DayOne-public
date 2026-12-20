import { drizzle } from "drizzle-orm/postgres";

// DB 연결을 만든다. 어느 역할로 붙을지는 실행하는 쪽이 정하므로 URL 을 밖에서 받는다.
// web 은 dayone_web(지표 표 읽기, 로그인 표와 저장한 계산 표 읽고 쓰기), collector 는 쓰기용 dayone_collector 의 URL 을 넘긴다.
// 드라이버는 drizzle-orm 내장 Postgres 드라이버다. 바꿀 일이 생기면 이 파일만 고친다.
export function createDb(url: string) {
  return drizzle(url);
}

// queries/<도메인>.ts 의 함수가 첫 인자로 받는 타입.
export type Db = ReturnType<typeof createDb>;

// 트랜잭션 안에서 부르는 queries 함수가 첫 인자로 받는 타입.
export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

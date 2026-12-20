// drizzle-kit 이 읽는 스키마 입구. 테이블을 정의한 파일을 모두 여기서 내보낸다.
// indicators 와 ai 는 collector 의 tb_collector_runs 를 참조한다.
// auth 는 로그인 표이고 다른 파일을 참조하지 않는다. saved-calculations 는 auth 의 tb_users 를 참조한다.
export * from "./collector.ts";
export * from "./indicators.ts";
export * from "./ai.ts";
export * from "./auth.ts";
export * from "./saved-calculations.ts";

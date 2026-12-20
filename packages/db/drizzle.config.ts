import { existsSync } from "node:fs";
import { defineConfig } from "drizzle-kit";

// 현재 폴더(pnpm --filter @dayone/db 로 실행하면 packages/db)의 .env 를 읽는다.
// CI 처럼 환경 변수로 넘기는 곳에는 파일이 없으므로 있을 때만 읽는다.
if (existsSync(".env")) process.loadEnvFile(".env");

const url = process.env.DATABASE_URL;
if (!url) {
  throw new Error("DATABASE_URL 이 없습니다. packages/db/.env 를 확인하세요.");
}

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/schema/index.ts",
  out: "./migrations",
  dbCredentials: { url },
});

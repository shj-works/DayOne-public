// 수집기 입구. 빌드 없이 node src/index.ts 로 바로 실행한다(pnpm start).
// 작업 이름을 인자로 주면 그 작업만, 안 주면 매일 작업을 모두 돌린다. 예: pnpm start ai
// 지난 기간 작업은 이름을 줄 때만 돈다. 예: pnpm start fx-backfill
import { existsSync } from "node:fs";
import { createDb } from "@dayone/db/client";
import { runBackfill } from "./backfill.ts";
import { BACKFILLS, DAILY_JOBS, isBackfillName, isDailyJobName } from "./jobs/index.ts";
import { runJob } from "./run-job.ts";
import { kstMidnight } from "./slot.ts";

// pnpm start 는 apps/collector 폴더에서 실행되므로 그 폴더의 .env 를 읽는다.
// GitHub Actions 처럼 환경 변수로 넘기는 곳에는 파일이 없으므로 있을 때만 읽는다.
if (existsSync(".env")) process.loadEnvFile(".env");

const url = process.env.DATABASE_URL;
if (!url) {
  throw new Error("DATABASE_URL 이 없습니다. apps/collector/.env 를 확인하세요.");
}

// 작업 이름이 틀렸으면 DB 에 붙기 전에 멈춘다.
const args = process.argv.slice(2);
const unknownNames = args.filter((name) => !isDailyJobName(name) && !isBackfillName(name));
if (unknownNames.length > 0) {
  const knownNames = [...Object.keys(DAILY_JOBS), ...Object.keys(BACKFILLS)];
  throw new Error(`없는 작업입니다: ${unknownNames.join(", ")}. 있는 작업: ${knownNames.join(", ")}`);
}
const names = args.length > 0 ? args : Object.keys(DAILY_JOBS);

const slotAt = kstMidnight(new Date());
console.log(`슬롯 ${slotAt.toISOString()} (KST 0시)`);

const db = createDb(url);
try {
  for (const name of names) {
    // 작업 하나가 실패해도 나머지는 계속 돌리고, 실패가 하나라도 있으면 종료 코드 1 로 끝낸다.
    // 이름은 위에서 모두 확인했으므로 둘 중 하나에 반드시 걸린다.
    let ok = false;
    if (isDailyJobName(name)) ok = await runJob(db, name, DAILY_JOBS[name], slotAt);
    else if (isBackfillName(name)) ok = await runBackfill(db, name, BACKFILLS[name], slotAt);
    if (!ok) process.exitCode = 1;
  }
} finally {
  // 성공하든 실패하든 끝나면 연결 풀을 닫는다.
  await db.$client.end();
}

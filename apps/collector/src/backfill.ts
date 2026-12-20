// 지난 기간 채우기. 기간을 구간 여러 개로 나누고, 구간마다 runJob 을 한 번씩 불러 실행 기록을 1행씩 남긴다.
// 구간의 슬롯은 구간 첫날 KST 0시다. 성공한 구간은 다음 실행에서 건너뛰므로, 하루에 다 못 끝내도 같은 명령으로 이어서 채운다.
// 한 번 성공한 구간은 다시 돌지 않는다. 다시 받으려면 그 실행 행의 status 를 failed 로 바꾼다.
import type { Db } from "@dayone/db/client";
import type { CollectorJob } from "@dayone/db/queries/collector";
import { findSucceededSlots } from "@dayone/db/queries/collector";
import type { Job } from "./run-job.ts";
import { runJob } from "./run-job.ts";
import type { DateRange } from "./slot.ts";
import { kstDateDaysBefore, kstMidnightOf } from "./slot.ts";

// 지난 기간 작업 하나.
export type Backfill = {
  // 채울 구간 목록. 먼저 채울 구간부터 돌려준다. yesterday 는 실행한 날의 어제(KST, YYYY-MM-DD)다.
  ranges: (yesterday: string) => DateRange[];
  // 한 번 실행할 때 돌릴 최대 구간 수. 출처 API 의 하루 호출 한도 안에서 정한다.
  rangesPerRun: number;
  // 구간 하나를 받아 저장하는 작업.
  rangeJob: (range: DateRange) => Job;
};

// 아직 성공하지 않은 구간을 앞에서부터 rangesPerRun 개까지 돌린다. slotAt 은 오늘 슬롯이다.
// 구간 하나가 실패하면 거기서 멈추고 false 를 돌려준다. 호출 한도 초과처럼 뒤 구간도 같은 까닭으로 실패하기 쉬워서다.
export async function runBackfill(
  db: Db,
  name: CollectorJob,
  backfill: Backfill,
  slotAt: Date,
): Promise<boolean> {
  const done = new Set((await findSucceededSlots(db, name)).map((slot) => slot.getTime()));
  const pending = backfill
    .ranges(kstDateDaysBefore(slotAt, 1))
    .filter((range) => !done.has(kstMidnightOf(range.first).getTime()));
  const batch = pending.slice(0, backfill.rangesPerRun);
  for (const range of batch) {
    const ok = await runJob(db, name, backfill.rangeJob(range), kstMidnightOf(range.first));
    if (!ok) return false;
  }
  console.log(`[${name}] 남은 구간 ${pending.length - batch.length}개`);
  return true;
}

// 작업 하나를 실행 기록(tb_collector_runs)과 함께 돌린다.
// 같은 작업.슬롯이 이미 성공했으면 건너뛰고, 실패했거나 도중에 끊겨 running 으로 남았으면 다시 돌린다.
// 같은 작업을 동시에 두 번 돌리는 경우는 가정하지 않는다.
import type { Db, Tx } from "@dayone/db/client";
import type { CollectorJob } from "@dayone/db/queries/collector";
import { claimRun, markRunFailed, markRunSucceeded } from "@dayone/db/queries/collector";

// 작업에 넘기는 실행 정보.
export type JobContext = {
  // 수집 전에 대상(등록된 지표 등)을 읽을 때만 쓴다. 쓰기는 저장 함수가 받는 tx 로 한다.
  db: Db;
  runId: number;
  slotAt: Date;
  // 외부 API 를 부르기 직전에 한 번씩 부른다. 작업이 실패해도 그때까지 센 수는 기록에 남는다.
  countApiCall: () => void;
};

// 저장 함수. 결과 요약 한 줄을 돌려주면 실행기가 화면에 찍는다.
export type SaveFn = (tx: Tx) => Promise<string>;

// 작업 하나. collect 는 외부 데이터를 받아 온 뒤 저장 함수를 돌려준다.
// 저장은 실행기가 성공 기록과 같은 트랜잭션에서 하므로, 데이터와 성공 표시가 함께 남거나 함께 사라진다.
export type Job = {
  collect: (ctx: JobContext) => Promise<SaveFn>;
};

// 실패 사유를 기록할 때의 최대 길이.
const ERROR_MAX_LENGTH = 2000;

// 성공했거나 이미 성공한 슬롯이라 건너뛰면 true, 실패하면 false 를 돌려준다.
export async function runJob(db: Db, name: CollectorJob, job: Job, slotAt: Date): Promise<boolean> {
  const runId = await claimRun(db, name, slotAt);
  if (runId === null) {
    console.log(`[${name}] 이 슬롯은 이미 성공해서 건너뜁니다.`);
    return true;
  }

  let apiCalls = 0;
  try {
    const save = await job.collect({
      db,
      runId,
      slotAt,
      countApiCall: () => {
        apiCalls += 1;
      },
    });
    const summary = await db.transaction(async (tx) => {
      const result = await save(tx);
      await markRunSucceeded(tx, runId, apiCalls);
      return result;
    });
    console.log(`[${name}] 성공: ${summary}`);
    return true;
  } catch (err) {
    const message = errorText(err);
    await markRunFailed(db, runId, apiCalls, message);
    console.error(`[${name}] 실패: ${message}`);
    return false;
  }
}

// 실패 사유를 기록용 글로 만든다.
// 쿼리 오류는 겉 메시지에 SQL 과 바인드 값 전체가 실려 아주 길어질 수 있으므로, 진짜 원인(cause)을 앞에 두고 길이를 자른다.
function errorText(err: unknown): string {
  if (!(err instanceof Error)) return String(err).slice(0, ERROR_MAX_LENGTH);
  const text = err.cause instanceof Error ? `${err.cause.message} / ${err.message}` : err.message;
  return text.slice(0, ERROR_MAX_LENGTH);
}

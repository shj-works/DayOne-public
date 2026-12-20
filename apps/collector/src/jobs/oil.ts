// 유가 작업. tb_indicators 에 등록된 EIA 지표의 일별 현물가를 받아, 새 날짜는 넣고 바뀐 값은 고친다.
// EIA 는 약 1주 늦게 올리고 지난 값을 고치기도 하므로, 매일 작업은 매번 최근 기간 전체를 다시 받는다.
import type { DailyValueInput } from "@dayone/db/queries/indicators";
import { findIndicatorsBySource, upsertDailyValues } from "@dayone/db/queries/indicators";
import type { Backfill } from "../backfill.ts";
import type { Job, JobContext, SaveFn } from "../run-job.ts";
import { kstDateDaysBefore, splitByYears } from "../slot.ts";
import { fetchEiaDailyPrices } from "../sources/eia.ts";

// 다시 받는 기간(일). 수집기가 이 기간에서 EIA 지연(약 1주)을 뺀 만큼 멈춰 있어도 빈 날짜가 채워진다.
const LOOKBACK_DAYS = 60;

// 지난 기간을 채우기 시작하는 날. EIA 는 1980~1984년이 0행, 1985~1989년이 1688행이다(2026-12-02 실측).
// 구간마다 값이 하나라도 있어야 성공으로 보므로, 빈 구간이 생기지 않게 1985년부터 나눈다.
const BACKFILL_FROM = "1985-01-01";

// 지난 기간을 나누는 해 수. 구간 하나를 EIA 한 번으로 받는다.
// 시리즈 2개를 5년 받으면 약 2500행이라 EIA 응답 한도(5000행) 안이다. 시리즈를 더해 한도를 넘으면 sources/eia.ts 가 실패로 알려 준다.
const BACKFILL_YEARS_PER_CALL = 5;

// 지난 기간 작업이 한 번 실행할 때 돌릴 최대 구간 수. 남은 구간(2026년 기준 9개)을 한 번에 모두 돌도록 넉넉히 잡는다.
const BACKFILL_RANGES_PER_RUN = 10;

// EIA 호출 한 번의 기간. end 가 없으면 가장 최근 값까지다.
type EiaCall = { start: string; end?: string };

// 매일 작업.
export const oilJob: Job = {
  collect: (ctx) => {
    const start = kstDateDaysBefore(ctx.slotAt, LOOKBACK_DAYS);
    return collectPrices(ctx, [{ start }], `${start} 이후`);
  },
};

// 지난 기간 작업. 5년 구간마다 실행 기록을 따로 남기므로, EIA 가 중간에 실패해도 앞서 성공한 구간은 저장되고
// 같은 명령을 다시 돌리면 실패한 구간부터 이어서 받는다. 차트에서 자주 보는 최근 구간부터 채운다.
export const oilBackfill: Backfill = {
  ranges: (yesterday) =>
    splitByYears({ first: BACKFILL_FROM, last: yesterday }, BACKFILL_YEARS_PER_CALL).reverse(),
  rangesPerRun: BACKFILL_RANGES_PER_RUN,
  rangeJob: (range) => ({
    collect: (ctx) =>
      collectPrices(ctx, [{ start: range.first, end: range.last }], `${range.first} ~ ${range.last}`),
  }),
};

// calls 마다 EIA 를 한 번씩 부르고, 저장 함수를 돌려준다. label 은 메시지에 쓰는 기간 설명이다.
async function collectPrices(ctx: JobContext, calls: EiaCall[], label: string): Promise<SaveFn> {
  const indicators = await findIndicatorsBySource(ctx.db, "eia");
  if (indicators.length === 0) {
    throw new Error("tb_indicators 에 eia 지표가 없습니다. 유가 시드 마이그레이션을 확인하세요.");
  }
  const seriesIds = indicators.map((i) => i.sourceKey);
  const idByKey = new Map(indicators.map((i) => [i.sourceKey, i.id]));

  const values: DailyValueInput[] = [];
  let skipped = 0;
  for (const call of calls) {
    ctx.countApiCall();
    const result = await fetchEiaDailyPrices(seriesIds, call.start, call.end);
    skipped += result.skipped;
    for (const p of result.prices) {
      const indicatorId = idByKey.get(p.seriesId);
      if (indicatorId === undefined) {
        throw new Error(`요청하지 않은 시리즈가 왔습니다: ${p.seriesId}`);
      }
      values.push({ indicatorId, valueDate: p.date, value: p.value });
    }
  }
  // 받는 기간(매일 작업 60일, 지난 기간 작업 5년 구간)에는 거래일이 반드시 있으므로, 하나도 없으면 출처 쪽 문제로 보고 실패로 남긴다.
  if (values.length === 0) {
    throw new Error(`EIA 에서 ${label} 값을 하나도 받지 못했습니다.`);
  }

  return async (tx) => {
    const changed = await upsertDailyValues(tx, values, ctx.runId);
    return `${label} 값 ${values.length}건, 넣거나 바뀐 값 ${changed}건, 형식 오류로 뺀 행 ${skipped}건`;
  };
}

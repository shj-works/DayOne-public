// 환율 작업. tb_indicators 에 등록된 수출입은행 통화의 날짜별 원화 환율을 받아, 새 날짜는 넣고 바뀐 값은 고친다.
// API 가 하루치씩만 주므로 날짜마다 한 번씩 부른다. 호출 한도는 하루 1000회다.
import type { DailyValueInput } from "@dayone/db/queries/indicators";
import { findIndicatorsBySource, upsertDailyValues } from "@dayone/db/queries/indicators";
import type { Backfill } from "../backfill.ts";
import type { Job, JobContext, SaveFn } from "../run-job.ts";
import type { DateRange } from "../slot.ts";
import { datesIn, fullMonthsIn, kstDateDaysBefore } from "../slot.ts";
import { fetchKoreaeximRates } from "../sources/koreaexim.ts";

// 다시 받는 기간(일)이자 한 번 실행할 때의 API 호출 수. 긴 연휴(열흘 안팎)보다 길게 잡아,
// 수집기가 며칠 멈췄다 돌아와도 빈 날짜가 채워진다.
const LOOKBACK_DAYS = 14;

// 지난 기간을 채우기 시작하는 날. 달 단위로 채우므로 1일로 둔다.
const BACKFILL_FROM = "2021-01-01";

// 지난 기간 작업이 한 번 실행할 때 채우는 달 수. 24개월이면 많아야 744회 부르므로,
// 하루 한도 1000회 안에서 매일 작업(14회)이 돌 여유가 남는다.
const BACKFILL_MONTHS_PER_RUN = 24;

// 매일 작업. 오늘 값은 오전 11시 무렵 고시되므로 어제까지만 받는다.
export const fxJob: Job = {
  collect: (ctx) =>
    collectRates(ctx, {
      first: kstDateDaysBefore(ctx.slotAt, LOOKBACK_DAYS),
      last: kstDateDaysBefore(ctx.slotAt, 1),
    }),
};

// 지난 기간 작업. 다 끝난 달만 최근 달부터 채우고, 이번 달은 매일 작업이 채운다.
export const fxBackfill: Backfill = {
  ranges: (yesterday) => fullMonthsIn({ first: BACKFILL_FROM, last: yesterday }).reverse(),
  rangesPerRun: BACKFILL_MONTHS_PER_RUN,
  rangeJob: (range) => ({ collect: (ctx) => collectRates(ctx, range) }),
};

// 구간의 날짜마다 환율을 받고, 저장 함수를 돌려준다.
async function collectRates(ctx: JobContext, range: DateRange): Promise<SaveFn> {
  const indicators = await findIndicatorsBySource(ctx.db, "koreaexim");
  if (indicators.length === 0) {
    throw new Error("tb_indicators 에 koreaexim 지표가 없습니다. 환율 시드 마이그레이션을 확인하세요.");
  }
  const curUnits = indicators.map((i) => i.sourceKey);

  const values: DailyValueInput[] = [];
  let skipped = 0;
  for (const date of datesIn(range)) {
    ctx.countApiCall();
    const day = await fetchKoreaeximRates(curUnits, date);
    skipped += day.skipped;
    for (const indicator of indicators) {
      const value = day.rates.get(indicator.sourceKey);
      if (value !== undefined) values.push({ indicatorId: indicator.id, valueDate: date, value });
    }
  }

  // 받는 기간이 14일 이상(매일 작업 14일, 지난 기간 작업 한 달)이라 고시일이 반드시 있으므로,
  // 하나도 없으면 출처 쪽 문제이거나 제공 기간 밖으로 보고 실패로 남긴다.
  if (values.length === 0) {
    throw new Error(`수출입은행에서 ${range.first} ~ ${range.last} 환율을 하나도 받지 못했습니다.`);
  }

  return async (tx) => {
    const changed = await upsertDailyValues(tx, values, ctx.runId);
    return `${range.first} ~ ${range.last} 값 ${values.length}건, 넣거나 바뀐 값 ${changed}건, 빠졌거나 형식 오류로 뺀 값 ${skipped}건`;
  };
}

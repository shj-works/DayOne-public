import "server-only";
import { findDailyValuesByCode, findLatestDailyValues } from "@dayone/db/queries/indicators";
import { cacheLife, cacheTag } from "next/cache";
import { getDb } from "@/lib/db";
import type { IndicatorCode } from "./indicators";

// 지표 하나의 마지막 값과 그 전 값. 날짜는 YYYY-MM-DD 다. 값이 하나뿐이면 previous 가 null 이다.
export type IndicatorSummary = {
  latest: { date: string; value: number };
  previous: { date: string; value: number } | null;
};

// 코드별 요약. 값이 하나도 없는 지표는 빠진다.
export type IndicatorSummaries = Partial<Record<string, IndicatorSummary>>;

// 차트에 넣는 값. 화면으로 보내는 크기를 줄이려고 날짜와 값을 같은 순서의 배열 두 개로 나눈다.
export type IndicatorSeries = { times: string[]; values: number[] };

// 아래 함수들은 결과를 캐시에 두고 미리 그린 화면에 넣는다.
// 수집기가 하루 두 번 값을 넣으므로 한 시간마다 새로 읽는다(cacheLife hours).
// 수집 직후 바로 바꾸고 싶으면 태그(indicators)로 비운다. 비우는 쪽은 배포 단계에서 붙인다.

export async function getIndicatorSummaries(): Promise<IndicatorSummaries> {
  "use cache";
  cacheLife("hours");
  cacheTag("indicators");

  const rows = await findLatestDailyValues(getDb(), 2);
  const summaries: IndicatorSummaries = {};
  // 같은 지표 안에서는 최근 날짜부터 오므로 처음 나온 행이 마지막 값, 두 번째 행이 그 전 값이다.
  for (const row of rows) {
    const point = { date: row.valueDate, value: Number(row.value) };
    const found = summaries[row.code];
    if (found === undefined) {
      summaries[row.code] = { latest: point, previous: null };
    } else {
      found.previous = point;
    }
  }
  return summaries;
}

export async function getIndicatorSeries(code: IndicatorCode): Promise<IndicatorSeries> {
  "use cache";
  cacheLife("hours");
  cacheTag("indicators");

  const rows = await findDailyValuesByCode(getDb(), code);
  return {
    times: rows.map((row) => row.valueDate),
    values: rows.map((row) => Number(row.value)),
  };
}

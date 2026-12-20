import type { IndicatorSeries } from "./data";

// 차트 기간 버튼. 고른 기간은 주소에 ?range=5y 처럼 남고, 기본 기간이면 주소에서 빠진다.
// 값은 늘 전체를 받아 두고, 기간은 차트에서 보이는 구간만 바꾼다.
export const RANGES = ["1m", "3m", "1y", "5y", "all"] as const;

export type Range = (typeof RANGES)[number];

export const DEFAULT_RANGE: Range = "1y";

// 기간별 개월 수.
const RANGE_MONTHS: Record<Exclude<Range, "all">, number> = {
  "1m": 1,
  "3m": 3,
  "1y": 12,
  "5y": 60,
};

// 마지막 날짜(YYYY-MM-DD)에서 기간만큼 앞선 날짜를 돌려준다. 전체(all)면 null 이다.
// 3월 31일의 1개월 전처럼 그 달에 없는 날이면 그 달 마지막 날로 맞춘다.
export function rangeStart(last: string, range: Range): string | null {
  if (range === "all") return null;
  const [year, month, day] = last.split("-").map(Number);
  const monthIndex = year * 12 + (month - 1) - RANGE_MONTHS[range];
  const startYear = Math.floor(monthIndex / 12);
  const startMonth = (monthIndex % 12) + 1;
  // Date.UTC 에 다음 달 0일을 주면 이번 달 마지막 날이 된다.
  const lastDay = new Date(Date.UTC(startYear, startMonth, 0)).getUTCDate();
  const startDay = Math.min(day, lastDay);
  return `${startYear}-${pad2(startMonth)}-${pad2(startDay)}`;
}

// 값 전체에서 마지막 날짜부터 기간만큼만 남긴다. 값이 없거나 전체(all)면 받은 값을 그대로 돌려준다.
// 첫 화면의 작은 차트처럼 브라우저로 보내는 값을 줄일 때 쓴다. 값이 기간보다 짧으면 전부 남는다.
export function sliceSeries(series: IndicatorSeries, range: Range): IndicatorSeries {
  if (series.times.length === 0) return series;
  const start = rangeStart(series.times[series.times.length - 1], range);
  if (start === null) return series;
  // 날짜는 오래된 순이므로 처음으로 start 와 같거나 늦은 자리부터 자른다.
  // 마지막 날짜는 늘 start 보다 늦으므로 자리를 못 찾는 일(-1)은 없다.
  const from = series.times.findIndex((time) => time >= start);
  return { times: series.times.slice(from), values: series.values.slice(from) };
}

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

// 수집 슬롯과 날짜 계산. 매일 작업은 그날, 지난 기간 작업은 구간 첫날의 KST 0시가 슬롯이고, DB 에는 UTC 시각으로 들어간다.
// 한국은 일광절약시간이 없으므로 9시간을 더하고 빼는 것으로 충분하다.
const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

// now 가 속한 한국 날짜의 0시를 돌려준다. 예: 한국 시각 12-01 10시에 돌리면 11-30T15:00Z 이다.
export function kstMidnight(now: Date): Date {
  const kst = new Date(now.getTime() + KST_OFFSET_MS);
  const midnightAsUtc = Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate());
  return new Date(midnightAsUtc - KST_OFFSET_MS);
}

// 슬롯의 한국 날짜에서 days 일 전 날짜를 YYYY-MM-DD 로 돌려준다. 예: 12-01 슬롯에서 60일 전은 2026-10-02 이다.
export function kstDateDaysBefore(slotAt: Date, days: number): string {
  return new Date(slotAt.getTime() + KST_OFFSET_MS - days * DAY_MS).toISOString().slice(0, 10);
}

// 날짜 구간. 양끝 날짜(YYYY-MM-DD)를 포함한다.
export type DateRange = { first: string; last: string };

// 한국 날짜(YYYY-MM-DD)의 0시를 돌려준다. 예: 2021-01-01 은 2020-12-31T15:00Z 이다.
export function kstMidnightOf(date: string): Date {
  return new Date(Date.parse(date) - KST_OFFSET_MS);
}

// 구간 안의 날짜를 차례대로 돌려준다.
export function datesIn(range: DateRange): string[] {
  const dates: string[] = [];
  for (let time = Date.parse(range.first); time <= Date.parse(range.last); time += DAY_MS) {
    dates.push(toDateText(time));
  }
  return dates;
}

// 구간 안에 통째로 들어가는 달을 차례대로 돌려준다. 예: 2021-01-01 ~ 2021-03-30 이면 1월과 2월이다.
export function fullMonthsIn(range: DateRange): DateRange[] {
  const start = new Date(range.first);
  const months: DateRange[] = [];
  for (let i = 0; ; i += 1) {
    const first = toDateText(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + i, 1));
    // 다음 달의 0일은 이번 달 말일이다.
    const last = toDateText(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + i + 1, 0));
    if (last > range.last) return months;
    if (first >= range.first) months.push({ first, last });
  }
}

// 구간을 years 해씩 나눈다. 예: 1980-01-01 ~ 1991-06-30 을 5해씩 나누면 1980~1984, 1985~1989, 1990-01-01 ~ 1991-06-30 이다.
export function splitByYears(range: DateRange, years: number): DateRange[] {
  const parts: DateRange[] = [];
  const firstYear = Number(range.first.slice(0, 4));
  for (let year = firstYear; `${year}-01-01` <= range.last; year += years) {
    const first = year === firstYear ? range.first : `${year}-01-01`;
    const lastOfYears = `${year + years - 1}-12-31`;
    parts.push({ first, last: lastOfYears < range.last ? lastOfYears : range.last });
  }
  return parts;
}

// 밀리초 시각을 UTC 날짜 YYYY-MM-DD 로 바꾼다.
function toDateText(time: number): string {
  return new Date(time).toISOString().slice(0, 10);
}

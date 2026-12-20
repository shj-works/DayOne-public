import type { Change } from "./change";

// 지표 값과 날짜를 화면 글자로 바꾼다. 서버 컴포넌트와 브라우저의 차트가 함께 쓴다.

// 값은 소수 둘째 자리까지 보인다.
const VALUE_OPTIONS: Intl.NumberFormatOptions = {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
};

// 같은 형식으로 여러 번 바꿀 때(차트 눈금) 쓰는 함수를 돌려준다.
export function createValueFormatter(locale: string): (value: number) => string {
  const format = new Intl.NumberFormat(locale, VALUE_OPTIONS);
  return (value) => format.format(value);
}

export function formatValue(locale: string, value: number): string {
  return createValueFormatter(locale)(value);
}

// 예: +12.30 (+0.85%). 비율이 없으면 차이만 보인다.
export function formatChange(locale: string, change: Change): string {
  const diff = new Intl.NumberFormat(locale, { ...VALUE_OPTIONS, signDisplay: "exceptZero" }).format(
    change.diff,
  );
  if (change.ratio === null) return diff;
  const ratio = new Intl.NumberFormat(locale, {
    style: "percent",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    signDisplay: "exceptZero",
  }).format(change.ratio);
  return `${diff} (${ratio})`;
}

// 날짜(YYYY-MM-DD)는 시각이 없으므로, 보는 사람의 시간대 때문에 하루 밀리지 않게 UTC 로 읽고 UTC 로 보인다.
export function formatDate(locale: string, date: string): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" }).format(
    new Date(`${date}T00:00:00Z`),
  );
}

// 환율 계산기의 금액. 보통은 소수 둘째 자리까지 보이고, 0 보다 크고 1 보다 작은 금액은 0.00 이 되지 않게
// 유효숫자 세 자리(0.000690)로 보인다. 통화 기호는 붙이지 않는다(엔과 위안이 같은 ¥ 라 화면이 통화 코드를 따로 붙인다).
export function formatAmount(locale: string, value: number): string {
  const small = value > 0 && value < 1;
  return new Intl.NumberFormat(
    locale,
    small ? { minimumSignificantDigits: 3, maximumSignificantDigits: 3 } : VALUE_OPTIONS,
  ).format(value);
}

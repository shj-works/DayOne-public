// AI 가격과 토큰 수를 화면 글자로 바꾼다.

// 100만 토큰당 가격은 $0.0375 처럼 센트 아래로 내려가므로 소수 넷째 자리까지 보인다. 끝의 0 은 둘째 자리까지만 남긴다.
// 화면 안내에 미국 달러라고 적으므로 언어와 상관없이 $ 만 붙인다(ko 기본값은 US$).
export function formatUsd(locale: string, value: number): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "USD",
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  }).format(value);
}

// 현지 통화 금액. 소수 자리는 통화마다 정해진 값(원.엔 0자리, 위안 2자리)을 따른다.
export function formatLocalCurrency(locale: string, currency: string, value: number): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
  }).format(value);
}

// 계산기의 한 달 비용. 0.5 보다 작은 금액은 원.엔에서 0 으로, 달러.위안에서 $0.00 으로 보이므로
// 유효숫자 두 자리($0.012, ₩0.30)로 보인다. 그 밖의 금액은 formatLocalCurrency 와 같다.
export function formatCost(locale: string, currency: string, value: number): string {
  const small = value > 0 && value < 0.5;
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
    ...(small ? { minimumSignificantDigits: 2, maximumSignificantDigits: 2 } : {}),
  }).format(value);
}

// 통화 기호(₩, $, ￥, ¥). 입력칸 이름 옆에 어느 통화로 받는지 보일 때 쓴다.
export function currencySymbol(locale: string, currency: string): string {
  const parts = new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
  }).formatToParts(0);
  return parts.find((part) => part.type === "currency")?.value ?? currency;
}

// 토큰 수(최대 입력 토큰, 사용량 합계). 1048576 은 ko 105만, en 1M 처럼 줄여 보인다.
export function formatTokens(locale: string, value: number): string {
  return new Intl.NumberFormat(locale, { notation: "compact" }).format(value);
}

// 줄여 보인 토큰 수의 숫자 부분. 나머지(조, T, 兆, 万亿 같은 단위)는 unit 으로 따로 준다.
const NUMBER_PART_TYPES = new Set(["integer", "group", "decimal", "fraction", "minusSign"]);

// formatTokens 와 같은 값을 숫자와 단위로 나눈다. ko 1081조는 1081 과 조, en 1081T 는 1081 과 T 가 된다.
// 숫자만 크게 보이고 단위는 작게 붙일 곳(원형 차트 가운데)에 쓴다. 네 언어 모두 단위가 숫자 뒤에 붙는다.
export function formatTokenParts(locale: string, value: number): { number: string; unit: string } {
  let number = "";
  let unit = "";
  for (const part of new Intl.NumberFormat(locale, { notation: "compact" }).formatToParts(value)) {
    if (NUMBER_PART_TYPES.has(part.type)) number += part.value;
    else unit += part.value;
  }
  return { number, unit };
}

// 비중(0~1)을 백분율로 보인다. 보통은 소수 첫째 자리(12.3%)까지 보이고,
// 그러면 0.0% 가 되는 작은 값은 유효숫자 두 자리(0.012%)로 보인다. 둘 중 더 자세한 쪽을 고른다(morePrecision).
export function formatShare(locale: string, value: number): string {
  return new Intl.NumberFormat(locale, {
    style: "percent",
    maximumFractionDigits: 1,
    maximumSignificantDigits: 2,
    roundingPriority: "morePrecision",
  }).format(value);
}

// 날짜(YYYY-MM-DD)는 시각이 없으므로, 보는 사람의 시간대 때문에 하루 밀리지 않게 UTC 로 읽고 UTC 로 보인다.
// features/indicators/format.ts 의 formatDate 와 같다. 기능끼리는 서로 부르지 않으므로 따로 둔다.
export function formatDate(locale: string, date: string): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" }).format(
    new Date(`${date}T00:00:00Z`),
  );
}

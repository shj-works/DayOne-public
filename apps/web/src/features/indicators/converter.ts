// 환율 계산기의 규칙. 계산기에 올리는 통화, 지표 값으로 1단위당 원화 값을 만드는 방법, 금액 범위와 바꾸는 계산을 둔다.
// 계산기 본문(components/converter-panel)이 브라우저에서 부르므로 DB 와 서버에 묶이지 않는 함수만 둔다.

import type { IndicatorSummaries } from "./data";
import type { IndicatorCode } from "./indicators";

// 환율 계산기 화면 주소. 언어(/ko)는 i18n/navigation 의 Link 가 붙인다.
export const FX_CONVERTER_HREF = "/converter";

// 계산기에 올리는 통화와 그 순서. 고른 통화는 주소에 ?from=JPY 처럼 남는다.
// 이름은 messages 네 언어의 FxConverter.currency 에 있다. ko.json 에 빠지면 타입 검사에서 걸린다.
// 역외 위안(cnh-krw)은 따로 정해진 통화 코드가 없어 CNY 로 적고, 이름에 역외라고 밝힌다(usd-rate 와 같다).
export const FX_CURRENCIES = ["KRW", "USD", "EUR", "JPY", "GBP", "CNY"] as const;

export type FxCurrency = (typeof FX_CURRENCIES)[number];

// 주소에 값이 없을 때 쓰는 통화와 금액. 1달러가 원화.엔화 등으로 얼마인지가 먼저 보인다.
export const DEFAULT_FROM: FxCurrency = "USD";
export const DEFAULT_AMOUNT = 1;

// 원화가 아닌 통화마다 원화 환율을 읽을 지표와, 그 지표 값이 몇 단위 기준인지. 엔은 100엔당 원이다.
const SOURCES: Record<Exclude<FxCurrency, "KRW">, { code: IndicatorCode; unit: number }> = {
  USD: { code: "usd-krw", unit: 1 },
  EUR: { code: "eur-krw", unit: 1 },
  JPY: { code: "jpy100-krw", unit: 100 },
  GBP: { code: "gbp-krw", unit: 1 },
  CNY: { code: "cnh-krw", unit: 1 },
};

// 1단위당 원화 값과 그 값의 기준일. 원화는 기준이라 1 이고 기준일이 없다.
export type KrwRate = { perUnit: number; date: string | null };

// 통화별 1단위당 원화 값. 환율이 없는 통화는 빠진다.
export type KrwRates = Partial<Record<FxCurrency, KrwRate>>;

// 지표마다 마지막 값으로 통화별 1단위당 원화 값을 만든다. 값이 없거나 0 이하인 통화는 넣지 않는다.
export function krwRates(summaries: IndicatorSummaries): KrwRates {
  const rates: KrwRates = { KRW: { perUnit: 1, date: null } };
  for (const currency of FX_CURRENCIES) {
    if (currency === "KRW") continue;
    const { code, unit } = SOURCES[currency];
    const latest = summaries[code]?.latest;
    if (latest === undefined || !(latest.value > 0)) continue;
    rates[currency] = { perUnit: latest.value / unit, date: latest.date };
  }
  return rates;
}

// 원화가 아닌 통화 환율의 기준일 범위. 보통은 한 날짜이고, 원화가 아닌 통화 환율이 하나도 없으면 null 이다.
export function rateDateRange(rates: KrwRates): { start: string; end: string } | null {
  const dates = FX_CURRENCIES.flatMap((currency) => {
    const date = rates[currency]?.date;
    return date === undefined || date === null ? [] : [date];
  }).sort();
  return dates.length === 0 ? null : { start: dates[0], end: dates[dates.length - 1] };
}

// 금액 칸이 받을 수 있는 범위. 가장 큰 금액(100억)을 가장 비싼 통화로 바꿔도 소수 둘째 자리까지 정확하게 계산된다.
export const AMOUNT_LIMIT = { min: 0, max: 10_000_000_000 };

// 금액을 범위 안으로 맞춘다. 주소를 손으로 고쳐 넣은 값(음수, Infinity)도 이것으로 맞춘다.
export function clampAmount(value: number): number {
  return Math.min(AMOUNT_LIMIT.max, Math.max(AMOUNT_LIMIT.min, value));
}

// 금액 칸 글자를 값으로 바꾼다. 비우면 null 이고(기본 금액으로 돌아간다), 숫자는 범위 안으로 맞춘다.
// 소수(12.5달러)도 받으므로 반올림하지 않는다.
export function parseAmount(text: string): number | null {
  const value = Number(text);
  if (text.trim() === "" || Number.isNaN(value)) return null;
  return clampAmount(value);
}

// from 통화 금액을 to 통화로 바꾼다. 원화를 거쳐 계산하며, 두 통화 중 하나라도 환율이 없으면 null 이다.
export function convert(
  amount: number,
  from: FxCurrency,
  to: FxCurrency,
  rates: KrwRates,
): number | null {
  const fromRate = rates[from];
  const toRate = rates[to];
  if (fromRate === undefined || toRate === undefined) return null;
  return (amount * fromRate.perUnit) / toRate.perUnit;
}

import type { Locale } from "next-intl";
import type { IndicatorSummaries } from "./data";

// 1달러가 그 언어의 현지 통화로 얼마인지. 다른 기능(AI 가격)이 달러 금액을 현지 통화로 함께 보일 때 쓴다.
export type UsdRate = { currency: "KRW" | "JPY" | "CNY"; perUsd: number };

// 원화 환율 지표의 마지막 값으로 계산한다. 한국어는 원, 일본어는 엔, 중국어는 위안이다.
// 엔과 위안은 원화를 거쳐 계산한 대략의 값이다. 위안은 역외 위안(cnh-krw) 환율을 쓴다.
// 영어는 미국 달러 그대로 보므로 null 이다. 계산에 필요한 지표 값이 없을 때도 null 이다.
// 언어를 더하면 아래 switch 에 빠진 경우가 생겨 타입 검사에서 걸린다.
export function usdRateFor(locale: Locale, summaries: IndicatorSummaries): UsdRate | null {
  const usd = summaries["usd-krw"]?.latest.value;
  if (usd === undefined) return null;
  switch (locale) {
    case "ko":
      return { currency: "KRW", perUsd: usd };
    case "ja":
      return crossRate("JPY", usd, summaries["jpy100-krw"]?.latest.value, 100);
    case "zh":
      return crossRate("CNY", usd, summaries["cnh-krw"]?.latest.value, 1);
    case "en":
      return null;
  }
}

// 달러 환율(1달러당 원)을 현지 통화 환율(unit 단위당 원)로 나눠 1달러당 현지 통화를 만든다. 엔 환율은 100엔 기준이라 unit 이 100 이다.
function crossRate(
  currency: UsdRate["currency"],
  usd: number,
  local: number | undefined,
  unit: number,
): UsdRate | null {
  if (local === undefined || local <= 0) return null;
  return { currency, perUsd: (usd / local) * unit };
}

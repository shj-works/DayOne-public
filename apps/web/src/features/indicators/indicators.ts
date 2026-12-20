// 화면에 보여 주는 지표와 그 순서. 코드는 DB tb_indicators.code 이자 주소(/ko/wti)와 번역 키(Indicators.name)다.
// 지표를 더할 때는 여기, INDICATOR_CATEGORY, messages 네 언어의 Indicators.name 을 함께 채운다.
export const INDICATOR_CODES = [
  "usd-krw",
  "eur-krw",
  "jpy100-krw",
  "gbp-krw",
  "cnh-krw",
  "brent",
  "wti",
] as const;

export type IndicatorCode = (typeof INDICATOR_CODES)[number];

// 지표 분류. 단위 글자(Indicators.unit)와 분류 이름(Indicators.category)을 고를 때 쓴다.
// fx 는 원화 환율, oil 은 배럴당 달러 유가다. 분류를 새로 더하면 messages 네 언어의 두 곳을 함께 채운다.
export const INDICATOR_CATEGORY: Record<IndicatorCode, "fx" | "oil"> = {
  "usd-krw": "fx",
  "eur-krw": "fx",
  "jpy100-krw": "fx",
  "gbp-krw": "fx",
  "cnh-krw": "fx",
  brent: "oil",
  wti: "oil",
};

// 분류별 지표 묶음. 분류와 지표의 순서는 INDICATOR_CODES 를 따른다. 첫 화면과 왼쪽 메뉴가 쓴다.
export const INDICATOR_GROUPS = [
  ...new Set(INDICATOR_CODES.map((code) => INDICATOR_CATEGORY[code])),
].map((category) => ({
  category,
  codes: INDICATOR_CODES.filter((code) => INDICATOR_CATEGORY[code] === category),
}));

// 주소에서 읽은 값이 화면에 있는 지표 코드인지 확인한다.
export function isIndicatorCode(value: string): value is IndicatorCode {
  return (INDICATOR_CODES as readonly string[]).includes(value);
}

// 지표 화면 주소. 언어(/ko)는 i18n/navigation 의 Link 가 붙인다.
export function indicatorHref(code: IndicatorCode): string {
  return `/${code}`;
}

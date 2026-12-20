import type { Locale } from "next-intl";
import type { IndicatorSummary } from "./data";

export type Direction = "up" | "down" | "flat";

// 마지막 값이 그 전 값보다 얼마나 바뀌었는지. ratio 는 0.0085 처럼 비율이다.
export type Change = { diff: number; ratio: number | null; direction: Direction };

// 그 전 값이 없으면 null 이다. 그 전 값이 0 이면 비율을 낼 수 없어 ratio 가 null 이다.
// WTI 는 음수로 마감한 날(2020-04-20)이 있으므로 비율의 기준은 그 전 값의 크기(절댓값)로 한다.
export function changeOf(summary: IndicatorSummary): Change | null {
  if (summary.previous === null) return null;
  const diff = summary.latest.value - summary.previous.value;
  const base = Math.abs(summary.previous.value);
  return {
    diff,
    ratio: base === 0 ? null : diff / base,
    direction: diff > 0 ? "up" : diff < 0 ? "down" : "flat",
  };
}

// 오르내림 글자색. 오를 때 ko.zh.ja 는 빨강, en 은 초록이다(2026-12-02 결정).
// 내릴 때는 그 지역 시세 화면에서 흔한 색을 따라 ko.ja 파랑, zh 초록, en 빨강으로 둔다.
// 어두운 테마에서는 같은 색의 400 단계를 쓴다. 600 은 남색 바탕에서 글자 대비가 4.5:1 에 못 미친다.
// 언어를 더하면 여기를 채워야 타입 검사를 통과한다.
const TREND_TEXT_CLASS: Record<Locale, Record<Direction, string>> = {
  ko: {
    up: "text-red-600 dark:text-red-400",
    down: "text-blue-600 dark:text-blue-400",
    flat: "text-muted-foreground",
  },
  en: {
    up: "text-green-600 dark:text-green-400",
    down: "text-red-600 dark:text-red-400",
    flat: "text-muted-foreground",
  },
  ja: {
    up: "text-red-600 dark:text-red-400",
    down: "text-blue-600 dark:text-blue-400",
    flat: "text-muted-foreground",
  },
  zh: {
    up: "text-red-600 dark:text-red-400",
    down: "text-green-600 dark:text-green-400",
    flat: "text-muted-foreground",
  },
};

export function trendTextClass(locale: Locale, direction: Direction): string {
  return TREND_TEXT_CLASS[locale][direction];
}

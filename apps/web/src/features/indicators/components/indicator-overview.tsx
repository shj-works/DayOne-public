import type { Locale } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { changeOf, trendTextClass } from "../change";
import type { IndicatorSummary } from "../data";
import { getIndicatorSeries, getIndicatorSummaries } from "../data";
import { formatChange, formatDate, formatValue } from "../format";
import type { IndicatorCode } from "../indicators";
import { INDICATOR_CATEGORY, INDICATOR_GROUPS, indicatorHref } from "../indicators";
import { sliceSeries } from "../ranges";
import { IndicatorSparkline } from "./indicator-sparkline";

// 작은 차트의 기간. 바꾸면 messages 네 언어의 Indicators.overviewRange 문구도 함께 고친다.
const OVERVIEW_RANGE = "1y";

// 첫 화면의 지표 묶음. 분류(환율, 유가)마다 제목과 카드 목록을 둔다.
// 카드에는 지표 이름, 마지막 값과 단위, 그 전 값과의 차이, 최근 1년 작은 차트, 기준일이 있다.
export async function IndicatorOverview() {
  const [t, locale, summaries] = await Promise.all([
    getTranslations("Indicators"),
    getLocale(),
    getIndicatorSummaries(),
  ]);

  return (
    <>
      {INDICATOR_GROUPS.map(({ category, codes }) => (
        <section
          key={category}
          aria-labelledby={`overview-${category}`}
          className="flex flex-col gap-3"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-x-2">
            <h2 id={`overview-${category}`} className="font-semibold">
              {t(`category.${category}`)}
            </h2>
            <span className="text-xs text-muted-foreground">{t("overviewRange")}</span>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {codes.map((code) => (
              <li key={code}>
                <OverviewCard code={code} locale={locale} summary={summaries[code]} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}

type CardProps = { code: IndicatorCode; locale: Locale; summary: IndicatorSummary | undefined };

// 카드 하나. 누르면 그 지표 화면(/ko/wti)으로 간다.
// 지표 화면은 빌드 때 미리 그려 두므로 prefetch 로 화면 전체를 미리 받아 둔다(indicator-cards 와 같은 이유).
// 값 전체는 지표 화면과 같은 캐시(getIndicatorSeries)에서 읽고, 브라우저에는 작은 차트 기간만큼만 잘라 보낸다.
async function OverviewCard({ code, locale, summary }: CardProps) {
  const [t, series] = await Promise.all([
    getTranslations("Indicators"),
    getIndicatorSeries(code),
  ]);
  const change = summary === undefined ? null : changeOf(summary);

  return (
    <Link
      href={indicatorHref(code)}
      prefetch={true}
      className="flex h-full flex-col gap-2 rounded-lg border p-4 transition-colors hover:bg-muted"
    >
      <span className="text-sm text-muted-foreground">{t(`name.${code}`)}</span>
      {summary === undefined ? (
        <span className="text-sm text-muted-foreground">{t("noValue")}</span>
      ) : (
        <span className="flex flex-wrap items-baseline gap-x-2">
          <span className="text-2xl font-semibold tabular-nums">
            {formatValue(locale, summary.latest.value)}
          </span>
          <span className="text-xs text-muted-foreground">
            {t(`unit.${INDICATOR_CATEGORY[code]}`)}
          </span>
          {change !== null && (
            <span
              className={cn("text-xs tabular-nums", trendTextClass(locale, change.direction))}
            >
              {formatChange(locale, change)}
            </span>
          )}
        </span>
      )}
      <IndicatorSparkline series={sliceSeries(series, OVERVIEW_RANGE)} />
      {summary !== undefined && (
        <span className="text-xs text-muted-foreground">
          {t("asOf", { date: formatDate(locale, summary.latest.date) })}
        </span>
      )}
    </Link>
  );
}

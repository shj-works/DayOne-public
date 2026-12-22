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
// 카드 맨 위 줄은 지표 이름과 기준일, 그 아래는 마지막 값과 단위, 그 전 값과의 차이, 맨 아래는 최근 1년 차트다.
// 넓은 화면에서도 2열로 두어 차트를 크게 보인다.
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
          <ul className="grid gap-3 sm:grid-cols-2">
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
// 기준일은 시안처럼 차트 위 배지로 두지 않고 이름 줄 오른쪽에 둔다. 차트 오른쪽 끝이 가장 최근 값이라 가리지 않으려는 것이다.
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
      className="card-surface flex h-full flex-col gap-2 p-4 transition-colors hover:bg-muted"
    >
      <span className="flex flex-wrap items-baseline justify-between gap-x-2">
        <span className="text-sm text-muted-foreground">{t(`name.${code}`)}</span>
        {summary !== undefined && (
          <span className="text-xs text-muted-foreground">
            {t("asOf", { date: formatDate(locale, summary.latest.date) })}
          </span>
        )}
      </span>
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
    </Link>
  );
}

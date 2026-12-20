import { getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { cn } from "@/lib/utils";
import { changeOf, trendTextClass } from "../change";
import { getIndicatorSeries, getIndicatorSummaries } from "../data";
import { formatChange, formatDate, formatValue } from "../format";
import type { IndicatorCode } from "../indicators";
import { INDICATOR_CATEGORY } from "../indicators";
import { IndicatorCards } from "./indicator-cards";
import { IndicatorChart } from "./indicator-chart";

type Props = { code: IndicatorCode };

// 지표 화면 본문. 위에서부터 고른 지표의 이름과 마지막 값, 차트, 지표 카드 목록이다.
// 지표 화면(/ko/wti)이 쓴다. 첫 화면(/ko)은 지표마다 작은 차트를 두는 indicator-overview 가 맡는다.
export async function IndicatorDashboard({ code }: Props) {
  const [t, locale, summaries, series] = await Promise.all([
    getTranslations("Indicators"),
    getLocale(),
    getIndicatorSummaries(),
    getIndicatorSeries(code),
  ]);
  const summary = summaries[code];
  const change = summary === undefined ? null : changeOf(summary);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-6">
      <section aria-labelledby="indicator-title" className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h1 id="indicator-title" className="text-lg font-semibold">
            {t(`name.${code}`)}
          </h1>
          {summary === undefined ? (
            <p className="text-muted-foreground">{t("noValue")}</p>
          ) : (
            <>
              <p className="flex flex-wrap items-baseline gap-x-2">
                <span className="text-3xl font-semibold tabular-nums">
                  {formatValue(locale, summary.latest.value)}
                </span>
                <span className="text-sm text-muted-foreground">
                  {t(`unit.${INDICATOR_CATEGORY[code]}`)}
                </span>
                {change !== null && (
                  <span
                    className={cn("text-sm tabular-nums", trendTextClass(locale, change.direction))}
                  >
                    {formatChange(locale, change)}
                  </span>
                )}
              </p>
              <p className="text-sm text-muted-foreground">
                {t("asOf", { date: formatDate(locale, summary.latest.date) })}
              </p>
            </>
          )}
        </div>
        {/* 차트는 주소의 ?range 를 읽으므로(useSearchParams) 미리 그린 화면에는 자리만 두고 브라우저에서 그린다.
            Next 문서(use-search-params)대로 Suspense 로 감싸며, 자리는 차트와 같은 높이라 화면이 밀리지 않는다.
            값이 하나도 없으면 위의 "데이터 없음" 문구만 보이고 차트는 두지 않는다. */}
        {series.times.length > 0 && (
          <Suspense fallback={<div className="h-88 rounded-lg bg-muted/50" />}>
            <IndicatorChart series={series} />
          </Suspense>
        )}
      </section>
      <IndicatorCards locale={locale} summaries={summaries} activeCode={code} />
    </main>
  );
}

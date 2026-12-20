"use client";

import type { IChartApi } from "lightweight-charts";
import { AreaSeries, ColorType, createChart } from "lightweight-charts";
import { useLocale, useTranslations } from "next-intl";
import { parseAsStringLiteral, useQueryState } from "nuqs";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { CHART_COLOR } from "../chart-theme";
import type { IndicatorSeries } from "../data";
import { createValueFormatter } from "../format";
import { DEFAULT_RANGE, RANGES, rangeStart } from "../ranges";

type Props = { series: IndicatorSeries };

// 지표 하나의 날짜별 값 차트와 기간 버튼. 값은 늘 전체를 받아 두고, 기간 버튼은 보이는 구간만 바꾼다.
// 고른 기간은 주소(?range=5y)에 남아 새로 고치거나 주소를 나눠도 그대로 보인다. 기간을 바꿔도 서버를 다시 부르지 않는다.
export function IndicatorChart({ series }: Props) {
  const t = useTranslations("IndicatorChart");
  const locale = useLocale();
  const [range, setRange] = useQueryState(
    "range",
    parseAsStringLiteral(RANGES).withDefault(DEFAULT_RANGE),
  );
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);

  // 차트를 만들고 값을 넣는다. 지표나 언어가 바뀌면 지우고 다시 만든다.
  useEffect(() => {
    const container = containerRef.current;
    if (container === null) return;

    const chart = createChart(container, {
      autoSize: true,
      layout: {
        background: { type: ColorType.Solid, color: "transparent" },
        textColor: CHART_COLOR.text,
        // 캔버스 글자도 화면 글꼴(Geist)로 맞춘다.
        fontFamily: getComputedStyle(container).fontFamily,
      },
      grid: {
        vertLines: { visible: false },
        horzLines: { color: CHART_COLOR.grid },
      },
      rightPriceScale: { borderVisible: false },
      // 화면 너비가 바뀌어도 고른 기간이 그대로 보이게 한다.
      timeScale: { borderVisible: false, lockVisibleTimeRangeOnResize: true },
      // 휴대폰에서 차트 위를 위아래로 밀면 차트 대신 화면이 움직이게 한다.
      handleScroll: { vertTouchDrag: false },
      localization: { locale, priceFormatter: createValueFormatter(locale) },
    });
    const area = chart.addSeries(AreaSeries, {
      lineColor: CHART_COLOR.line,
      topColor: CHART_COLOR.areaTop,
      bottomColor: CHART_COLOR.areaBottom,
      lineWidth: 2,
      priceLineVisible: false,
    });
    area.setData(series.times.map((time, index) => ({ time, value: series.values[index] })));
    chartRef.current = chart;

    return () => {
      chartRef.current = null;
      chart.remove();
    };
  }, [series, locale]);

  // 고른 기간만큼 보이게 한다. 위 차트를 다시 만든 뒤에도 기간을 다시 맞추도록 series, locale 도 함께 본다.
  // 기간이 값 전체보다 길면(값이 쌓인 지 1년이 안 된 지표의 5Y 등) 전체를 보인다.
  useEffect(() => {
    const chart = chartRef.current;
    if (chart === null || series.times.length === 0) return;
    const first = series.times[0];
    const last = series.times[series.times.length - 1];
    const start = rangeStart(last, range);
    if (start === null || start <= first) {
      chart.timeScale().fitContent();
    } else {
      chart.timeScale().setVisibleRange({ from: start, to: last });
    }
  }, [series, locale, range]);

  return (
    <div className="flex h-88 flex-col gap-2">
      <div role="group" aria-label={t("rangeLabel")} className="flex flex-wrap gap-1">
        {RANGES.map((value) => (
          <Button
            key={value}
            variant={value === range ? "secondary" : "ghost"}
            size="sm"
            aria-pressed={value === range}
            onClick={() => setRange(value)}
          >
            {t(`ranges.${value}`)}
          </Button>
        ))}
      </div>
      <div ref={containerRef} className="min-h-0 flex-1" />
    </div>
  );
}

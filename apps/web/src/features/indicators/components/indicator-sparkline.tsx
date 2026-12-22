"use client";

import { AreaSeries, ColorType, createChart } from "lightweight-charts";
import { useEffect, useRef } from "react";
import { CHART_COLOR } from "../chart-theme";
import type { IndicatorSeries } from "../data";

type Props = { series: IndicatorSeries };

// 첫 화면 카드 안의 작은 차트. 눈금, 격자, 마지막 값 표시 없이 받은 값 전체를 선 하나로 보인다.
// 카드 전체가 링크이므로 차트는 마우스와 터치를 받지 않는다(pointer-events-none). 그래서 끌기, 확대, 십자선도 생기지 않는다.
// 값이 둘보다 적으면 선을 그릴 수 없어 같은 높이의 빈 자리만 둔다. 그래도 카드 높이는 다른 지표와 같다.
export function IndicatorSparkline({ series }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);

  // 차트를 만들고 값을 넣는다. 값이 바뀌면 지우고 다시 만든다.
  useEffect(() => {
    const container = containerRef.current;
    if (container === null || series.times.length < 2) return;

    const chart = createChart(container, {
      autoSize: true,
      layout: {
        background: { type: ColorType.Solid, color: "transparent" },
        // TradingView 링크는 모든 화면 아래쪽의 출처(site-footer)에 있으므로, 작은 차트를 가리는 로고는 끈다.
        attributionLogo: false,
      },
      grid: { vertLines: { visible: false }, horzLines: { visible: false } },
      rightPriceScale: { visible: false },
      // 카드 너비가 바뀌어도 값 전체가 보이게 한다.
      timeScale: { visible: false, lockVisibleTimeRangeOnResize: true },
    });
    const area = chart.addSeries(AreaSeries, {
      lineColor: CHART_COLOR.line,
      topColor: CHART_COLOR.areaTop,
      bottomColor: CHART_COLOR.areaBottom,
      lineWidth: 2,
      priceLineVisible: false,
      lastValueVisible: false,
    });
    area.setData(series.times.map((time, index) => ({ time, value: series.values[index] })));
    chart.timeScale().fitContent();

    return () => chart.remove();
  }, [series]);

  return <div ref={containerRef} aria-hidden="true" className="pointer-events-none h-24" />;
}

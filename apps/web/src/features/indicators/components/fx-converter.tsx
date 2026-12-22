import { getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { InfoTip } from "@/components/ui/info-tip";
import { krwRates, rateDateRange } from "../converter";
import { getIndicatorSummaries } from "../data";
import { formatDate } from "../format";
import { ConverterPanel } from "./converter-panel";

// 환율 계산기 화면의 본문. 지표 카드와 같은 캐시(getIndicatorSummaries)의 마지막 환율로 통화별 원화 값을 만들어 넘긴다.
// 계산기는 주소의 입력값을 읽으므로(useSearchParams) 미리 그린 화면에는 자리만 두고 브라우저에서 그린다.
// Next 문서(use-search-params)대로 Suspense 로 감싼다(ai-cost-calculator 와 같은 이유).
// 기준일과 출처 안내 아이콘은 주소와 상관없으므로 Suspense 밖에 두어 미리 그린 화면에 들어간다. 출처 안내 글은 아이콘을 열 때 그린다.
export async function FxConverter() {
  const [t, locale, summaries] = await Promise.all([
    getTranslations("FxConverter"),
    getLocale(),
    getIndicatorSummaries(),
  ]);
  const rates = krwRates(summaries);
  const range = rateDateRange(rates);

  // 원화가 아닌 통화 환율이 하나도 없으면 바꿀 수 있는 통화가 없으므로 계산기 대신 안내만 보인다.
  if (range === null) return <p className="text-muted-foreground">{t("noRates")}</p>;

  return (
    <>
      <Suspense fallback={<div className="h-120 rounded-lg bg-muted/50" />}>
        <ConverterPanel rates={rates} />
      </Suspense>
      <div className="flex items-center gap-1 text-xs text-muted-foreground">
        <p>
          {range.start === range.end
            ? t("asOf", { date: formatDate(locale, range.start) })
            : t("asOfRange", {
                start: formatDate(locale, range.start),
                end: formatDate(locale, range.end),
              })}
        </p>
        <InfoTip>
          <p>{t("sourceNote")}</p>
          <p>{t("bankNote")}</p>
        </InfoTip>
      </div>
    </>
  );
}

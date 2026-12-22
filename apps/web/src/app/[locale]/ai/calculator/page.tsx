import { getLocale, getTranslations } from "next-intl/server";
import { InfoTip } from "@/components/ui/info-tip";
import { AiCostCalculator } from "@/features/ai/components/ai-cost-calculator";
import { getIndicatorSummaries } from "@/features/indicators/data";
import { usdRateFor } from "@/features/indicators/usd-rate";

// AI 비용 계산기 화면(/ko/ai/calculator). 화면 틀은 빌드 때 언어마다 한 번씩 미리 그리고,
// 입력값(?job=developer)을 읽는 계산기 본문은 브라우저에서 그린다.
// 현지 통화 금액에 쓸 환율은 지표 기능에서 받아 AI 기능에 넘긴다(ai/page.tsx 와 같은 이유).
export default async function AiCalculatorPage() {
  const [t, locale, summaries] = await Promise.all([
    getTranslations("AiCalculator"),
    getLocale(),
    getIndicatorSummaries(),
  ]);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-6">
      <div className="flex items-center gap-1">
        <h1 className="text-lg font-semibold">{t("title")}</h1>
        <InfoTip>
          <p>{t("intro")}</p>
        </InfoTip>
      </div>
      <AiCostCalculator localRate={usdRateFor(locale, summaries)} />
    </main>
  );
}

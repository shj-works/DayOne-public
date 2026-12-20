import { getLocale, getTranslations } from "next-intl/server";
import { AiUsageRanking } from "@/features/ai/components/ai-usage-ranking";
import { getIndicatorSummaries } from "@/features/indicators/data";
import { usdRateFor } from "@/features/indicators/usd-rate";

// AI 모델 가격 화면(/ko/ai). 주소에 바뀌는 값이 없어 빌드 때 언어마다 한 번씩 미리 그린다.
// 정해진 이름의 폴더(ai)가 [indicator] 보다 먼저 맞춰지므로 /ko/ai 는 지표 화면으로 가지 않는다.
// 현지 통화 금액에 쓸 환율은 지표 기능에서 받아 AI 기능에 넘긴다. 기능끼리는 서로 부르지 않으므로 이 화면에서 잇는다.
export default async function AiPricesPage() {
  const [t, locale, summaries] = await Promise.all([
    getTranslations("AiPrices"),
    getLocale(),
    getIndicatorSummaries(),
  ]);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-6">
      <h1 className="text-lg font-semibold">{t("title")}</h1>
      <AiUsageRanking localRate={usdRateFor(locale, summaries)} />
    </main>
  );
}

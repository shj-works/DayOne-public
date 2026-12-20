import { getTranslations } from "next-intl/server";
import { AiPriceOverview } from "@/features/ai/components/ai-price-overview";
import { AiUsageOverview } from "@/features/ai/components/ai-usage-overview";
import { IndicatorOverview } from "@/features/indicators/components/indicator-overview";

// 첫 화면(/ko). 기능마다 요약 묶음을 차례로 보여 준다. 지금은 AI 사용량 묶음(회사 점유율, 모델 순위),
// 지표 묶음(환율, 유가), AI 모델 가격 묶음이다.
// 기능끼리는 서로 부르지 않으므로 여러 기능의 묶음은 이 화면에서 모은다.
// 지표 하나의 자세한 화면은 [indicator]/page.tsx, AI 모델 가격 전체는 ai/page.tsx 가 맡는다.
export default async function HomePage() {
  const t = await getTranslations("Home");

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-6">
      <h1 className="text-lg font-semibold">{t("title")}</h1>
      <AiUsageOverview />
      <IndicatorOverview />
      <AiPriceOverview />
    </main>
  );
}

import { Suspense } from "react";
import type { CalculatorModel } from "../calculator";
import { getAiModelPrices } from "../data";
import { AI_PROVIDERS, modelLabel } from "../models";
import type { LocalRate } from "./ai-usage-ranking";
import { CostCalculator } from "./cost-calculator";

// AI 비용 계산기 화면의 본문. 가격표 화면과 같은 캐시(getAiModelPrices)에서 읽고,
// 입력과 출력 가격이 모두 있는 모델만 회사 순서대로 골라 계산기에 넘긴다.
// 계산기는 주소의 입력값을 읽으므로(useSearchParams) 미리 그린 화면에는 자리만 두고 브라우저에서 그린다.
// Next 문서(use-search-params)대로 Suspense 로 감싼다(indicator-dashboard 의 차트와 같은 이유).
export async function AiCostCalculator({ localRate }: { localRate: LocalRate | null }) {
  const prices = await getAiModelPrices();
  const models: CalculatorModel[] = AI_PROVIDERS.flatMap((provider) =>
    provider.modelKeys.flatMap((key) => {
      const price = prices[key];
      if (price === undefined || price.input === null || price.output === null) return [];
      return [
        {
          key,
          label: modelLabel(key),
          provider: provider.name,
          input: price.input,
          output: price.output,
        },
      ];
    }),
  );

  return (
    <Suspense fallback={<div className="h-144 rounded-lg bg-muted/50" />}>
      <CostCalculator models={models} localRate={localRate} />
    </Suspense>
  );
}

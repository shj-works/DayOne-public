import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getAiModelPrices } from "../data";
import { formatUsd } from "../format";
import { AI_PRICES_HREF, AI_PROVIDERS, modelLabel } from "../models";

// 첫 화면의 AI 모델 가격 묶음. 회사마다 카드 하나에 모델별 입력 / 출력 가격(100만 토큰당 미국 달러)을 보인다.
// 모델마다 어두운 칸 한 줄이고, 입력과 출력 가격은 카드 안에서 세로 줄을 맞춘다(subgrid). 넓은 화면에서도 2열이다.
// 카드를 누르면 가격표 화면(/ko/ai)으로 간다. 그 화면도 빌드 때 미리 그려 두므로 prefetch 로 화면 전체를 미리 받아 둔다.
// 값이 없는 칸은 - 로 보이고, 가격을 찾지 못한 모델은 데이터 없음을 보인다.
export async function AiPriceOverview() {
  const [t, locale, prices] = await Promise.all([
    getTranslations("AiPrices"),
    getLocale(),
    getAiModelPrices(),
  ]);
  const usd = (value: number | null) => (value === null ? "-" : formatUsd(locale, value));

  return (
    <section aria-labelledby="overview-ai" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-2">
        <h2 id="overview-ai" className="font-semibold">
          {t("title")}
        </h2>
        <span className="text-xs text-muted-foreground">{t("overviewUnit")}</span>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2">
        {AI_PROVIDERS.map((provider) => (
          <li key={provider.id}>
            <Link
              href={AI_PRICES_HREF}
              prefetch={true}
              className="card-surface flex h-full flex-col gap-2 p-4 transition-colors hover:bg-muted"
            >
              <span className="text-sm text-muted-foreground">{provider.name}</span>
              <ul className="grid grid-cols-[minmax(0,1fr)_auto_auto] gap-x-4 gap-y-1 text-sm">
                {provider.modelKeys.map((modelKey) => {
                  const price = prices[modelKey];
                  return (
                    <li
                      key={modelKey}
                      className="col-span-3 grid grid-cols-subgrid items-baseline rounded-md bg-background/50 px-2 py-1.5"
                    >
                      <span className="min-w-0 truncate font-mono">{modelLabel(modelKey)}</span>
                      {price === undefined ? (
                        <span className="col-span-2 text-right text-muted-foreground">
                          {t("noData")}
                        </span>
                      ) : (
                        <>
                          <span className="text-right tabular-nums">{usd(price.input)}</span>
                          <span className="text-right tabular-nums">{usd(price.output)}</span>
                        </>
                      )}
                    </li>
                  );
                })}
              </ul>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

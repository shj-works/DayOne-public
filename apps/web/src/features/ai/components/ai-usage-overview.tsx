import { getLocale, getTranslations } from "next-intl/server";
import { InfoTip } from "@/components/ui/info-tip";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { getAiUsageRanking } from "../data";
import { formatDate, formatShare, formatTokenParts } from "../format";
import { AI_PRICES_HREF } from "../models";
import { buildUsageOverview, companyName, TOP_MODELS } from "../usage-overview";
import type { DonutSlice } from "./company-share-donut";
import { CompanyShareDonut } from "./company-share-donut";

// 첫 화면의 AI 사용량 묶음. 왼쪽은 회사별 점유율 원형 차트, 오른쪽은 많이 쓰인 모델 순위다.
// 둘 다 가격표 화면(/ko/ai)과 같은 캐시(getAiUsageRanking)에서 읽으므로 기간과 비중이 그 화면과 맞는다.
// 원형 차트는 마우스와 키보드에 반응해야 하므로 브라우저 컴포넌트로 두고, 글자는 여기서 언어에 맞게 만들어 넘긴다.
export async function AiUsageOverview() {
  const [t, locale, ranking] = await Promise.all([
    getTranslations("AiUsageOverview"),
    getLocale(),
    getAiUsageRanking(),
  ]);

  const heading = (
    <h2 id="overview-usage" className="font-semibold">
      {t("title")}
    </h2>
  );

  if (ranking === null || ranking.rows.length === 0) {
    return (
      <section aria-labelledby="overview-usage" className="flex flex-col gap-3">
        {heading}
        <p className="text-sm text-muted-foreground">{t("noUsage")}</p>
      </section>
    );
  }

  const { slices, models } = buildUsageOverview(ranking);
  const total = formatTokenParts(locale, ranking.totalTokens);
  const donutSlices: DonutSlice[] = slices.map((slice) => ({
    name: slice.companyId === null ? t("other") : companyName(slice.companyId),
    share: slice.share,
    shareText: formatShare(locale, slice.share),
    stroke: slice.color.stroke,
    dot: slice.color.dot,
  }));

  return (
    <section aria-labelledby="overview-usage" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-2">
        <div className="flex items-center gap-1">
          {heading}
          <InfoTip>
            <p>{t("freeNote")}</p>
          </InfoTip>
        </div>
        <span className="text-xs text-muted-foreground">
          {t("period", {
            start: formatDate(locale, ranking.start),
            end: formatDate(locale, ranking.end),
          })}
        </span>
      </div>
      <div className="card-surface grid gap-6 p-4 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:gap-8">
        <div className="flex flex-col gap-3">
          <h3 className="text-sm text-muted-foreground">{t("companies")}</h3>
          <CompanyShareDonut
            slices={donutSlices}
            totalLabel={t("totalLabel")}
            totalNumber={total.number}
            totalUnit={total.unit}
          />
        </div>
        <div className="flex flex-col gap-3">
          <h3 className="text-sm text-muted-foreground">{t("models", { count: TOP_MODELS })}</h3>
          <ol className="flex flex-col gap-3">
            {models.map((model, index) => (
              <li
                key={model.modelId}
                className="grid grid-cols-[1.5rem_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1"
              >
                <span className="text-right text-sm text-muted-foreground tabular-nums">
                  {index + 1}
                </span>
                <span className="flex min-w-0 items-center gap-2">
                  <span
                    aria-hidden="true"
                    className={cn("size-2 shrink-0 rounded-full", model.color.dot)}
                  />
                  <span className="truncate font-mono text-sm">{model.modelId}</span>
                </span>
                <span className="text-sm tabular-nums">{formatShare(locale, model.share)}</span>
                {/* 막대 길이는 1위 모델 대비 사용량이다. 값은 바로 위 비중 글자로 읽힌다. */}
                <span aria-hidden="true" className="col-span-2 col-start-2 h-1.5">
                  <span
                    className="block h-full rounded-r-sm bg-primary"
                    style={{ width: `${model.ratio * 100}%` }}
                  />
                </span>
              </li>
            ))}
          </ol>
          <Link
            href={AI_PRICES_HREF}
            prefetch={true}
            className="self-start text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          >
            {t("more")}
          </Link>
        </div>
      </div>
    </section>
  );
}

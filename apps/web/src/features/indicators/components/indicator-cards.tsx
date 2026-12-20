import type { Locale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { changeOf, trendTextClass } from "../change";
import type { IndicatorSummaries } from "../data";
import { formatChange, formatValue } from "../format";
import type { IndicatorCode } from "../indicators";
import { INDICATOR_CODES, indicatorHref } from "../indicators";

type Props = { locale: Locale; summaries: IndicatorSummaries; activeCode: IndicatorCode };

// 지표 카드 목록. 카드를 누르면 그 지표 화면으로 가서 위의 차트가 바뀐다.
// 지금 보는 지표의 카드는 테두리를 진하게 하고 aria-current 로 알린다.
// 지표 화면은 빌드 때 미리 그려 두므로 prefetch 로 화면 전체를 미리 받아 둔다.
// 미리 그린 화면은 서버를 깨우지 않고 정적 캐시에서 내려준다(Next 문서 optimizing-prefetching).
export async function IndicatorCards({ locale, summaries, activeCode }: Props) {
  const t = await getTranslations("Indicators");

  return (
    <nav aria-label={t("cardsLabel")}>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
        {INDICATOR_CODES.map((code) => {
          const summary = summaries[code];
          const change = summary === undefined ? null : changeOf(summary);
          const active = code === activeCode;
          return (
            <li key={code}>
              <Link
                href={indicatorHref(code)}
                prefetch={true}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-full flex-col gap-1 rounded-lg border p-3 transition-colors hover:bg-muted",
                  active && "border-foreground",
                )}
              >
                <span className="text-sm text-muted-foreground">{t(`name.${code}`)}</span>
                {summary === undefined ? (
                  <span className="text-sm text-muted-foreground">{t("noValue")}</span>
                ) : (
                  <span className="text-lg font-semibold tabular-nums">
                    {formatValue(locale, summary.latest.value)}
                  </span>
                )}
                {change !== null && (
                  <span
                    className={cn("text-xs tabular-nums", trendTextClass(locale, change.direction))}
                  >
                    {formatChange(locale, change)}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

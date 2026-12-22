import type { Locale } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { InfoTip } from "@/components/ui/info-tip";
import type { AiUsageRow } from "../data";
import { getAiUsageRanking } from "../data";
import { formatDate, formatLocalCurrency, formatShare, formatTokens, formatUsd } from "../format";

// 현지 통화 금액을 함께 보일 때 쓰는 환율(1달러가 현지 통화로 얼마인지).
// 화면(app/[locale]/ai/page.tsx)이 지표 기능에서 계산해 넘긴다. null 이면 미국 달러만 보인다.
export type LocalRate = { currency: string; perUsd: number };

// 가격 칸과 그 순서. 칸 이름은 messages 네 언어의 AiPrices.columns 에 있다.
const PRICE_COLUMNS = ["input", "output", "cacheRead", "cacheWrite"] as const;

// AI 모델 가격 화면의 본문. OpenRouter 에서 많이 쓰인 모델부터 한 줄씩 두고, 회사 공식 가격을 옆에 붙인다.
// 위에 단위를 두고, 합산 기간, 가격 출처, 환율, 캐시 안내는 그 옆 i 아이콘에 접어 둔다. 좁은 화면에서는 표만 옆으로 밀어 본다.
// 표 상자에 relative 를 둔다. 값 없음 칸의 화면 낭독기용 글자(sr-only)는 위치가 absolute 라서, 이것이 없으면 상자 밖으로 빠져 페이지 전체가 옆으로 넓어진다.
export async function AiUsageRanking({ localRate }: { localRate: LocalRate | null }) {
  const [t, locale, ranking] = await Promise.all([
    getTranslations("AiPrices"),
    getLocale(),
    getAiUsageRanking(),
  ]);

  if (ranking === null || ranking.rows.length === 0) {
    return <p className="text-sm text-muted-foreground">{t("noUsage")}</p>;
  }

  return (
    <>
      <div className="flex items-center gap-1 text-sm text-muted-foreground">
        <p>{t("unitNote")}</p>
        <InfoTip>
          <p>
            {t("usageNote", {
              start: formatDate(locale, ranking.start),
              end: formatDate(locale, ranking.end),
            })}
          </p>
          <p>{t("priceNote")}</p>
          {localRate !== null && (
            <p>
              {t("localNote", {
                rate: formatLocalCurrency(locale, localRate.currency, localRate.perUsd),
              })}
            </p>
          )}
          <p>{t("cacheNote")}</p>
        </InfoTip>
      </div>
      <div className="card-surface relative overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-xs text-muted-foreground">
            <tr>
              <th scope="col" className="px-3 py-2 text-right font-medium">
                {t("columns.rank")}
              </th>
              <th scope="col" className="px-3 py-2 text-left font-medium">
                {t("columns.model")}
              </th>
              <th scope="col" className="px-3 py-2 text-right font-medium">
                {t("columns.usage")}
              </th>
              {PRICE_COLUMNS.map((column) => (
                <th key={column} scope="col" className="px-3 py-2 text-right font-medium">
                  {t(`columns.${column}`)}
                </th>
              ))}
              <th scope="col" className="px-3 py-2 text-right font-medium">
                {t("columns.maxInput")}
              </th>
            </tr>
          </thead>
          <tbody>
            {ranking.rows.map((row, index) => (
              <UsageRow
                key={row.modelId}
                rank={index + 1}
                row={row}
                locale={locale}
                localRate={localRate}
              />
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

type RowProps = {
  rank: number;
  row: AiUsageRow;
  locale: Locale;
  localRate: LocalRate | null;
};

// 모델 한 줄. 사용량 칸에는 토큰 수와 그 아래 비중을 보인다.
// 회사 공식 가격을 잇지 못한 모델은 가격 칸을 합쳐 공식 가격 확인 안 됨을 보인다.
// 값이 없는 칸은 화면에 - 를 보이고, 화면 낭독기에는 없음이라고 읽힌다.
async function UsageRow({ rank, row, locale, localRate }: RowProps) {
  const t = await getTranslations("AiPrices");
  const { price } = row;
  const none = (
    <>
      <span aria-hidden="true">-</span>
      <span className="sr-only">{t("none")}</span>
    </>
  );

  return (
    <tr className="border-t">
      <td className="px-3 py-2 text-right tabular-nums">{rank}</td>
      <th scope="row" className="px-3 py-2 text-left font-mono font-normal whitespace-nowrap">
        {row.modelId}
      </th>
      <td className="px-3 py-2 text-right whitespace-nowrap tabular-nums">
        <span className="block">{formatTokens(locale, row.tokens)}</span>
        <span className="block text-xs text-muted-foreground">
          {formatShare(locale, row.share)}
        </span>
      </td>
      {price === null ? (
        <td colSpan={PRICE_COLUMNS.length + 1} className="px-3 py-2 text-muted-foreground">
          {t("noOfficialPrice")}
        </td>
      ) : (
        <>
          {PRICE_COLUMNS.map((column) => {
            const value = price[column];
            return (
              <td key={column} className="px-3 py-2 text-right whitespace-nowrap tabular-nums">
                {value === null ? (
                  none
                ) : (
                  <>
                    <span className="block">{formatUsd(locale, value)}</span>
                    {localRate !== null && (
                      <span className="block text-xs text-muted-foreground">
                        {t("approx", {
                          amount: formatLocalCurrency(
                            locale,
                            localRate.currency,
                            value * localRate.perUsd,
                          ),
                        })}
                      </span>
                    )}
                  </>
                )}
              </td>
            );
          })}
          <td className="px-3 py-2 text-right whitespace-nowrap tabular-nums">
            {price.maxInputTokens === null ? none : formatTokens(locale, price.maxInputTokens)}
          </td>
        </>
      )}
    </tr>
  );
}

import { getLocale, getTranslations } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { countCharacters, tokenGroups } from "../token-pieces";
import TOKENIZER_DEMO from "../tokenizer-demo.json";
import { TokenChips, TokenLegend } from "./token-chips";

// 네 언어로 같은 뜻의 문장을 미리 쪼개 둔 결과(tokenizer-demo.json)를 나란히 보인다. 빌드 때 그려 두므로 파일을 받지 않는다.
// 언어 순서는 routing.locales 를 따르고, 막대는 조각 수를 가장 많은 언어에 맞춰 견준다(한 가지 값이라 범례 없이 숫자를 옆에 적는다).
export async function TokenizerCompare() {
  const [t, locale] = await Promise.all([getTranslations("Tokenizer"), getLocale()]);
  const languageNames = new Intl.DisplayNames([locale], { type: "language" });
  const rows = routing.locales.map((code) => {
    const { text, ids, tokens, added } = TOKENIZER_DEMO[code];
    return {
      code,
      name: languageNames.of(code) ?? code,
      chars: countCharacters(text),
      tokenCount: ids.length,
      groups: tokenGroups(tokens, ids, added),
    };
  });
  const maxTokens = Math.max(...rows.map((row) => row.tokenCount));

  return (
    <section className="card-surface flex flex-col gap-4 p-4">
      <div className="flex flex-col gap-1">
        <h2 className="font-medium">{t("compareTitle")}</h2>
        <p className="text-sm text-muted-foreground">{t("compareNote")}</p>
      </div>
      <ul className="flex flex-col gap-5">
        {rows.map((row) => (
          <li key={row.code} className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="font-medium">{row.name}</span>
              <span className="text-muted-foreground tabular-nums">
                {t("counts", { chars: row.chars, tokens: row.tokenCount })}
              </span>
            </div>
            <div aria-hidden="true" className="h-2 rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary"
                style={{ width: `${(row.tokenCount / maxTokens) * 100}%` }}
              />
            </div>
            <TokenChips groups={row.groups} label={t("chipsLabel")} lang={row.code} />
          </li>
        ))}
      </ul>
      <TokenLegend
        groups={rows.flatMap((row) => row.groups)}
        labels={{ split: t("kinds.split"), special: t("kinds.special") }}
      />
    </section>
  );
}

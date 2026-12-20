"use client";

import { useLocale, useTranslations } from "next-intl";
import { parseAsFloat, parseAsStringLiteral, useQueryStates } from "nuqs";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import type { KrwRates } from "../converter";
import {
  AMOUNT_LIMIT,
  clampAmount,
  convert,
  DEFAULT_AMOUNT,
  DEFAULT_FROM,
  FX_CURRENCIES,
  parseAmount,
} from "../converter";
import { formatAmount } from "../format";

// 주소에 남기는 입력값. 금액과 통화가 기본값과 같으면 주소에서 빠진다.
// 값을 바꿔도 서버를 다시 부르지 않는다(nuqs 기본값 shallow).
const QUERY = {
  amount: parseAsFloat.withDefault(DEFAULT_AMOUNT),
  from: parseAsStringLiteral(FX_CURRENCIES).withDefault(DEFAULT_FROM),
};

type Props = { rates: KrwRates };

// 환율 계산기 본문. 위는 바꿀 통화와 금액이고, 아래는 나머지 통화로 바꾼 금액 목록이다.
// 입력값은 주소(?amount=100&from=JPY)에 남아 새로 고치거나 주소를 나눠도 그대로 보인다.
// 환율이 없는 통화는 고를 수 없고, 목록에서는 금액 대신 "환율 없음"으로 보인다.
// 금액에는 통화 기호를 붙이지 않는다. 엔과 위안이 같은 ¥ 라서 줄마다 통화 코드를 따로 붙인다.
export function ConverterPanel({ rates }: Props) {
  const t = useTranslations("FxConverter");
  const locale = useLocale();
  const fromId = useId();
  const [query, setQuery] = useQueryStates(QUERY);
  const amount = clampAmount(query.amount);
  const targets = FX_CURRENCIES.filter((currency) => currency !== query.from);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 rounded-lg border p-4">
        <div className="flex flex-col gap-2">
          <span id={fromId} className="text-sm text-muted-foreground">
            {t("fromLabel")}
          </span>
          <div role="group" aria-labelledby={fromId} className="flex flex-wrap gap-1">
            {FX_CURRENCIES.map((currency) => (
              <Button
                key={currency}
                variant={currency === query.from ? "secondary" : "ghost"}
                size="sm"
                aria-pressed={currency === query.from}
                disabled={rates[currency] === undefined}
                onClick={() => setQuery({ from: currency })}
                className="font-mono"
              >
                {currency}
              </Button>
            ))}
          </div>
        </div>
        <AmountField
          label={t("amount", { currency: t(`currency.${query.from}`) })}
          value={amount}
          onCommit={(nextAmount) => setQuery({ amount: nextAmount })}
        />
      </div>
      <section aria-labelledby="converter-result" className="flex flex-col gap-3">
        <h2 id="converter-result" className="font-semibold">
          {t("resultTitle")}
        </h2>
        <ul aria-labelledby="converter-result" className="flex flex-col divide-y rounded-lg border">
          {targets.map((currency) => {
            const value = convert(amount, query.from, currency, rates);
            return (
              <li
                key={currency}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-3 px-4 py-3"
              >
                <span className="flex min-w-0 items-baseline gap-2">
                  <span className="font-mono text-sm">{currency}</span>
                  <span className="truncate text-xs text-muted-foreground">
                    {t(`currency.${currency}`)}
                  </span>
                </span>
                {value === null ? (
                  <span className="text-right text-sm text-muted-foreground">{t("noRate")}</span>
                ) : (
                  <span className="text-right text-lg font-semibold break-all tabular-nums">
                    {formatAmount(locale, value)}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

type AmountFieldProps = {
  label: string;
  value: number;
  onCommit: (value: number | null) => void;
};

// 금액 입력칸. 글자를 고칠 때마다 값을 바로 넘겨 목록이 함께 바뀐다.
// 고치는 동안에는 친 글자를 그대로 두고(비운 칸, 범위를 넘은 수), 칸을 떠나면 실제로 쓰는 금액으로 다시 보인다.
function AmountField({ label, value, onCommit }: AmountFieldProps) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-1 sm:max-w-xs">
      <label htmlFor={id} className="text-sm text-muted-foreground">
        {label}
      </label>
      <input
        id={id}
        type="number"
        inputMode="decimal"
        min={AMOUNT_LIMIT.min}
        max={AMOUNT_LIMIT.max}
        step="any"
        value={draft ?? String(value)}
        onChange={(event) => {
          setDraft(event.target.value);
          onCommit(parseAmount(event.target.value));
        }}
        onBlur={() => setDraft(null)}
        className="h-8 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 text-base tabular-nums transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm dark:bg-input/30"
      />
    </div>
  );
}

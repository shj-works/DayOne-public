"use client";

import { useLocale, useTranslations } from "next-intl";
import { parseAsInteger, parseAsStringLiteral, useQueryStates } from "nuqs";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { InfoTip } from "@/components/ui/info-tip";
import type { CalculatorModel, CostRow, Limit } from "../calculator";
import {
  costRows,
  DEFAULT_JOB,
  DEFAULT_WORK_DAYS,
  JOBS,
  LIMITS,
  monthlyTokens,
  parseField,
  payShare,
  planRows,
  resolveInputs,
} from "../calculator";
import {
  currencySymbol,
  formatCost,
  formatDate,
  formatLocalCurrency,
  formatShare,
  formatTokens,
} from "../format";
import { PLANS, PLANS_CHECKED_ON } from "../plans";
import type { LocalRate } from "./ai-usage-ranking";

// 주소에 남기는 입력값. 직업과 사용 일수는 기본값과 같으면 주소에서 빠지고, 나머지는 넣은 칸만 남는다.
// 값을 바꿔도 서버를 다시 부르지 않는다(nuqs 기본값 shallow).
const QUERY = {
  job: parseAsStringLiteral(JOBS).withDefault(DEFAULT_JOB),
  requests: parseAsInteger,
  input: parseAsInteger,
  output: parseAsInteger,
  days: parseAsInteger.withDefault(DEFAULT_WORK_DAYS),
  pay: parseAsInteger,
};

// 환율이 없을 때(영어 화면, 환율 지표가 아직 없을 때)는 금액과 월 실수령액을 미국 달러로 다룬다.
const USD: LocalRate = { currency: "USD", perUsd: 1 };

// 구독 요금제 요금은 사용량과 상관없이 정해진 값이므로 줄 순서를 처음 한 번만 정한다.
const PLAN_ROWS = planRows(PLANS);

type Props = { models: CalculatorModel[]; localRate: LocalRate | null };

// AI 비용 계산기 본문. 위는 사용량 입력이고, 그 아래는 모델별 한 달 API 비용, 맨 아래는 구독 요금제 한 달 요금이다.
// 두 목록 모두 싼 순서로 보인다.
// 입력값은 주소(?job=developer&pay=3500000)에 남아 새로 고치거나 주소를 나눠도 그대로 보인다.
// 금액은 환율이 있으면 현지 통화로, 없으면 미국 달러로 보이며, 월 실수령액도 같은 통화로 받는다.
export function CostCalculator({ models, localRate }: Props) {
  const t = useTranslations("AiCalculator");
  const locale = useLocale();
  const [query, setQuery] = useQueryStates(QUERY);
  const { usage, days, pay } = resolveInputs(query);
  const money = localRate ?? USD;
  const tokens = monthlyTokens(usage, days);
  const rows = costRows(models, tokens);

  // 미국 달러 금액을 보일 통화 금액으로 바꾼다.
  const amountText = (usd: number) => formatCost(locale, money.currency, usd * money.perUsd);
  // 미국 달러 금액이 월 실수령액의 얼마인지. 실수령액을 넣지 않았거나 0 이면 null 이다.
  const shareText = (usd: number) => {
    const share = payShare(usd * money.perUsd, pay);
    return share === null ? null : t("ofPay", { share: formatShare(locale, share) });
  };
  // 가장 싼 모델과 가장 비싼 모델 칸의 작은 글씨. 모델 이름 뒤에 월급 대비 비중을 붙인다.
  const tileDetail = (row: CostRow) => {
    const share = shareText(row.usd);
    return share === null ? row.model.label : `${row.model.label} · ${share}`;
  };

  // 환율 안내는 API 비용과 요금제 요금 모두에 해당하므로 두 i 아이콘에 모두 넣는다. 환율이 없으면 넣지 않는다.
  const rateNote =
    localRate === null ? null : (
      <p>
        {t("rateNote", {
          rate: formatLocalCurrency(locale, localRate.currency, localRate.perUsd),
        })}
      </p>
    );

  return (
    <div className="flex flex-col gap-6">
      <section aria-labelledby="calculator-input" className="card-surface flex flex-col gap-4 p-4">
        <div className="flex items-center gap-1">
          <h2 id="calculator-input" className="font-semibold">
            {t("inputTitle")}
          </h2>
          <InfoTip>
            <p>{t("jobNote")}</p>
          </InfoTip>
        </div>
        {/* 직업을 고르면(같은 직업을 다시 눌러도) 고쳐 둔 하루 사용량을 지우고 그 직업의 추정값으로 돌아간다.
            사용 일수와 월 실수령액은 직업과 상관이 없으므로 그대로 둔다. */}
        <div role="group" aria-label={t("jobLabel")} className="flex flex-wrap gap-1">
          {JOBS.map((job) => (
            <Button
              key={job}
              variant={job === query.job ? "secondary" : "ghost"}
              size="sm"
              aria-pressed={job === query.job}
              onClick={() => setQuery({ job, requests: null, input: null, output: null })}
            >
              {t(`jobs.${job}`)}
            </Button>
          ))}
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <NumberField
            label={t("requests")}
            value={usage.requests}
            limit={LIMITS.requests}
            onCommit={(requests) => setQuery({ requests })}
          />
          <NumberField
            label={t("inputTokens")}
            value={usage.inputTokens}
            limit={LIMITS.inputTokens}
            onCommit={(input) => setQuery({ input })}
          />
          <NumberField
            label={t("outputTokens")}
            value={usage.outputTokens}
            limit={LIMITS.outputTokens}
            onCommit={(output) => setQuery({ output })}
          />
          <NumberField
            label={t("days")}
            value={days}
            limit={LIMITS.days}
            onCommit={(nextDays) => setQuery({ days: nextDays })}
          />
          <NumberField
            label={t("pay", { currency: currencySymbol(locale, money.currency) })}
            value={pay}
            limit={LIMITS.pay}
            onCommit={(nextPay) => setQuery({ pay: nextPay })}
            hint={
              pay !== null && pay > 0
                ? formatLocalCurrency(locale, money.currency, pay)
                : t("payHint")
            }
          />
        </div>
      </section>
      <section aria-labelledby="calculator-result" className="flex flex-col gap-4">
        <div className="flex items-center gap-1">
          <h2 id="calculator-result" className="font-semibold">
            {t("resultTitle")}
          </h2>
          <InfoTip>
            <p>{t("formulaNote")}</p>
            <p>{t("scopeNote")}</p>
            {rateNote}
          </InfoTip>
        </div>
        {rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("noPrices")}</p>
        ) : (
          <>
            <dl className="grid gap-3 sm:grid-cols-3">
              <StatTile
                label={t("monthlyTokens")}
                value={formatTokens(locale, tokens.input + tokens.output)}
                detail={t("tokenSplit", {
                  input: formatTokens(locale, tokens.input),
                  output: formatTokens(locale, tokens.output),
                })}
              />
              <StatTile
                label={t("cheapest")}
                value={amountText(rows[0].usd)}
                detail={tileDetail(rows[0])}
              />
              <StatTile
                label={t("priciest")}
                value={amountText(rows[rows.length - 1].usd)}
                detail={tileDetail(rows[rows.length - 1])}
              />
            </dl>
            <CostList
              id="calculator-list"
              title={t("listLabel")}
              items={rows.map((row) => ({
                key: row.model.key,
                label: row.model.label,
                provider: row.model.provider,
                amount: amountText(row.usd),
                share: shareText(row.usd),
                ratio: row.ratio,
              }))}
            />
          </>
        )}
      </section>
      <section aria-labelledby="calculator-plans" className="flex flex-col gap-4">
        <div className="flex items-center gap-1">
          <h2 id="calculator-plans" className="font-semibold">
            {t("plansTitle")}
          </h2>
          <InfoTip>
            <p>{t("plansNote")}</p>
            <p>{t("plansSource", { date: formatDate(locale, PLANS_CHECKED_ON) })}</p>
            {rateNote}
          </InfoTip>
        </div>
        <CostList
          id="calculator-plan-list"
          title={t("plansList")}
          items={PLAN_ROWS.map((row) => ({
            key: row.plan.key,
            label: row.plan.label,
            provider: row.plan.provider,
            amount: amountText(row.usd),
            share: shareText(row.usd),
            ratio: row.ratio,
            href: row.plan.source,
          }))}
        />
      </section>
    </div>
  );
}

type NumberFieldProps = {
  label: string;
  value: number | null;
  limit: Limit;
  onCommit: (value: number | null) => void;
  hint?: string;
};

// 숫자 입력칸 하나. 글자를 고칠 때마다 값을 바로 넘겨 결과가 함께 바뀐다.
// 고치는 동안에는 친 글자를 그대로 두고(비운 칸, 범위를 넘은 수), 칸을 떠나면 실제로 쓰는 값으로 다시 보인다.
function NumberField({ label, value, limit, onCommit, hint }: NumberFieldProps) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm text-muted-foreground">
        {label}
      </label>
      <input
        id={id}
        type="number"
        inputMode="numeric"
        min={limit.min}
        max={limit.max}
        step={1}
        value={draft ?? (value === null ? "" : String(value))}
        onChange={(event) => {
          setDraft(event.target.value);
          onCommit(parseField(event.target.value, limit));
        }}
        onBlur={() => setDraft(null)}
        className="h-8 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 text-base tabular-nums transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm dark:bg-input/30"
      />
      {hint !== undefined && <span className="text-xs text-muted-foreground">{hint}</span>}
    </div>
  );
}

type StatTileProps = { label: string; value: string; detail: string };

// 결과 위의 숫자 칸 하나. 이름, 큰 값, 작은 글씨 설명 순서다.
function StatTile({ label, value, detail }: StatTileProps) {
  return (
    <div className="card-surface flex flex-col gap-1 p-4">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-2xl font-semibold tabular-nums">{value}</dd>
      <dd className="truncate text-xs text-muted-foreground">{detail}</dd>
    </div>
  );
}

// 금액 목록의 한 줄. amount 와 share 는 화면에 보일 글자이고, ratio 는 막대 길이(0~1)다.
// href 가 있으면 이름을 그 주소로 가는 새 창 링크로 보인다(요금제의 확인한 공식 페이지).
type CostItem = {
  key: string;
  label: string;
  provider: string;
  amount: string;
  share: string | null;
  ratio: number;
  href?: string;
};

type CostListProps = { id: string; title: string; items: CostItem[] };

// 금액 목록 하나(모델별 API 비용, 요금제별 요금). 줄마다 이름과 회사, 금액과 월급 대비 비중, 막대를 보인다.
function CostList({ id, title, items }: CostListProps) {
  return (
    <div className="card-surface flex flex-col gap-3 p-4">
      <h3 id={id} className="text-sm text-muted-foreground">
        {title}
      </h3>
      <ol aria-labelledby={id} className="flex flex-col gap-3">
        {items.map((item) => (
          <li
            key={item.key}
            className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1"
          >
            <span className="flex min-w-0 items-baseline gap-2">
              {item.href === undefined ? (
                <span className="truncate font-mono text-sm">{item.label}</span>
              ) : (
                <a
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="truncate font-mono text-sm underline-offset-4 hover:underline"
                >
                  {item.label}
                </a>
              )}
              <span className="shrink-0 text-xs text-muted-foreground">{item.provider}</span>
            </span>
            <span className="text-right text-sm tabular-nums">
              {item.amount}
              {item.share !== null && (
                <span className="ml-2 text-xs text-muted-foreground">{item.share}</span>
              )}
            </span>
            {/* 막대 길이는 이 목록에서 가장 비싼 줄 대비 금액이다. 값은 바로 위 금액 글자로 읽힌다. */}
            <span aria-hidden="true" className="col-span-2 h-1.5">
              <span
                className="block h-full rounded-r-sm bg-primary"
                style={{ width: `${item.ratio * 100}%` }}
              />
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

import "server-only";
import { findAiTokenTotals, findLatestAiPrices } from "@dayone/db/queries/ai";
import { cacheLife, cacheTag } from "next/cache";
import { getDb } from "@/lib/db";
import { AI_MODEL_KEYS } from "./models";
import type { PriceCandidates } from "./usage-match";
import { isRankedSlug, priceCandidates, usageCompanyId, usageModelId } from "./usage-match";

// 모델 하나의 가장 최근 가격. 가격은 토큰 100만 개당 미국 달러이고, 그 가격이 없는 칸은 null 이다.
// maxInputTokens 는 한 번에 넣을 수 있는 최대 토큰 수다.
export type AiModelPrice = {
  input: number | null;
  output: number | null;
  cacheRead: number | null;
  cacheWrite: number | null;
  maxInputTokens: number | null;
};

// 모델 키별 가격. 가격을 찾지 못한 모델은 빠진다.
export type AiModelPrices = Partial<Record<string, AiModelPrice>>;

type PriceRow = Awaited<ReturnType<typeof findLatestAiPrices>>[number];

// 결과를 캐시에 두고 미리 그린 화면에 넣는다. 수집기가 하루 두 번 가격을 확인하므로 한 시간마다 새로 읽는다(cacheLife hours).
// 수집 직후 바로 바꾸고 싶으면 태그(ai-prices)로 비운다. 비우는 쪽은 배포 단계에서 붙인다.
export async function getAiModelPrices(): Promise<AiModelPrices> {
  "use cache";
  cacheLife("hours");
  cacheTag("ai-prices");

  const rows = await findLatestAiPrices(getDb(), AI_MODEL_KEYS);
  const prices: AiModelPrices = {};
  for (const row of rows) {
    prices[row.modelKey] = toModelPrice(row);
  }
  return prices;
}

// 사용량 순위의 한 줄. modelId 는 날짜 꼬리를 뗀 OpenRouter 이름이고, tokens 는 기간 합계다.
// share 는 OpenRouter 전체 토큰 수 대비 비중(0~1)이다. price 가 null 이면 회사 공식 가격을 잇지 못한 모델이다.
export type AiUsageRow = {
  modelId: string;
  tokens: number;
  share: number;
  price: AiModelPrice | null;
};

// 회사 하나의 기간 사용량. companyId 는 OpenRouter 이름의 회사 앞머리(deepseek)이고, tokens 는 무료 변형까지 더한 합계다.
// share 는 OpenRouter 전체 토큰 수 대비 비중(0~1)이다.
export type AiCompanyUsage = {
  companyId: string;
  tokens: number;
  share: number;
};

// 사용량 순위. start 와 end 는 합산한 기간(YYYY-MM-DD, 양끝 포함)이고, totalTokens 는 같은 기간 OpenRouter 전체 토큰 수다.
// rows 는 모델별, companies 는 회사별 합계이고 둘 다 사용량이 많은 순서다. 회사를 알 수 없는 other 는 companies 에서 빠진다.
export type AiUsageRanking = {
  start: string;
  end: string;
  totalTokens: number;
  rows: AiUsageRow[];
  companies: AiCompanyUsage[];
};

// 사용량을 더하는 기간(일). 수집기(apps/collector/src/jobs/ai-usage.ts)가 날마다 다시 받는 기간과 같다.
const USAGE_DAYS = 30;

// 캐시 주기는 가격표와 같다. 사용량과 가격 어느 쪽이 바뀌어도 비울 수 있게 두 태그를 단다.
// 사용량이 아직 하나도 없으면 null 이다.
export async function getAiUsageRanking(): Promise<AiUsageRanking | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("ai-usage", "ai-prices");

  const db = getDb();
  const totals = await findAiTokenTotals(db, USAGE_DAYS);
  if (totals === null) return null;

  // 비중의 분모는 other 와 :free 까지 더한 OpenRouter 전체 토큰 수다.
  // 30일 합계는 지금 1e15 안팎이라 number 로 더해도 정확하다(정확한 한도는 약 9e15).
  // 회사별 합계에는 :free 도 더한다. 무료로 쓰인 토큰도 그 회사 모델이 처리한 양이기 때문이다.
  let allTokens = 0;
  const tokensById = new Map<string, number>();
  const tokensByCompany = new Map<string, number>();
  for (const row of totals.rows) {
    const tokens = Number(row.totalTokens);
    allTokens += tokens;
    const companyId = usageCompanyId(row.modelSlug);
    if (companyId !== null) {
      tokensByCompany.set(companyId, (tokensByCompany.get(companyId) ?? 0) + tokens);
    }
    if (!isRankedSlug(row.modelSlug)) continue;
    const modelId = usageModelId(row.modelSlug);
    tokensById.set(modelId, (tokensById.get(modelId) ?? 0) + tokens);
  }

  const models = [...tokensById].map(([modelId, tokens]) => ({
    modelId,
    tokens,
    candidates: priceCandidates(modelId),
  }));
  const keys = [...new Set(models.flatMap((m) => m.candidates?.keys ?? []))];
  // 가격을 이을 회사의 모델이 하나도 없으면 가격을 읽지 않는다.
  const priceRows = keys.length === 0 ? [] : await findLatestAiPrices(db, keys);
  const priceRowByKey = new Map(priceRows.map((row) => [row.modelKey, row]));

  const rows: AiUsageRow[] = [];
  for (const { modelId, tokens, candidates } of models) {
    const priceRow = findOfficialPrice(candidates, priceRowByKey);
    const price = priceRow === undefined ? null : toModelPrice(priceRow);
    // 회사 공식 가격이 입력과 출력 모두 0 이면 무료 모델이라 가격을 견줄 대상이 아니므로 뺀다.
    if (price !== null && price.input === 0 && price.output === 0) continue;
    rows.push({ modelId, tokens, share: tokens / allTokens, price });
  }
  rows.sort((a, b) => b.tokens - a.tokens);

  const companies: AiCompanyUsage[] = [...tokensByCompany].map(([companyId, tokens]) => ({
    companyId,
    tokens,
    share: tokens / allTokens,
  }));
  companies.sort((a, b) => b.tokens - a.tokens);
  return { start: totals.start, end: totals.end, totalTokens: allTokens, rows, companies };
}

// 후보 키를 앞에서부터 보고, 회사가 직접 파는 가격(제공사가 맞는 행)만 고른다.
// 다른 업체가 대신 파는 가격을 공식 가격으로 잘못 붙이지 않기 위해서다.
function findOfficialPrice(
  candidates: PriceCandidates | null,
  priceRowByKey: Map<string, PriceRow>,
): PriceRow | undefined {
  if (candidates === null) return undefined;
  for (const key of candidates.keys) {
    const row = priceRowByKey.get(key);
    if (row !== undefined && row.provider === candidates.provider) return row;
  }
  return undefined;
}

function toModelPrice(row: PriceRow): AiModelPrice {
  return {
    input: toNumber(row.inputUsdPerMillion),
    output: toNumber(row.outputUsdPerMillion),
    cacheRead: toNumber(row.cacheReadUsdPerMillion),
    cacheWrite: toNumber(row.cacheWriteUsdPerMillion),
    maxInputTokens: row.maxInputTokens,
  };
}

function toNumber(value: string | null): number | null {
  return value === null ? null : Number(value);
}

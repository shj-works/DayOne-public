import type { AnyColumn } from "drizzle-orm";
import { and, desc, eq, gte, inArray, ne, notInArray, sql } from "drizzle-orm";
import { toChunks } from "../chunks.ts";
import type { Db, Tx } from "../client.ts";
import { tbAiModelDailyTokens, tbAiModelPrices, tbAiModels } from "../schema/ai.ts";
import { excluded } from "../upsert.ts";

// 수집기가 넘기는 모델 하나. 값이 없거나 형식이 틀린 칸은 null 이다.
// 가격은 토큰 1개당 미국 달러이고, numeric 칸에 넣으므로 문자열로 받는다.
export type AiModelInput = {
  modelKey: string;
  provider: string | null;
  mode: string | null;
  maxInputTokens: number | null;
  maxOutputTokens: number | null;
  deprecationDate: string | null;
  inputUsdPerToken: string | null;
  outputUsdPerToken: string | null;
  cacheReadUsdPerToken: string | null;
  cacheWriteUsdPerToken: string | null;
};

// 가격 칸 4개. 직전 가격과 바뀌었는지 비교할 때 쓴다.
const PRICE_KEYS = [
  "inputUsdPerToken",
  "outputUsdPerToken",
  "cacheReadUsdPerToken",
  "cacheWriteUsdPerToken",
] as const;

// 모델 목록을 갱신하고, 모델별 직전 가격과 하나라도 다른 가격만 이번 슬롯으로 넣는다.
// 수집기가 한 트랜잭션 안에서 부른다.
export async function saveAiSnapshot(
  tx: Tx,
  models: AiModelInput[],
  run: { runId: number; slotAt: Date },
): Promise<{ modelCount: number; priceCount: number }> {
  // 1) model_key 기준으로 넣거나 고친다. first_seen_at 은 처음 넣을 때만 채워지고 그 뒤로는 그대로다.
  const idByKey = new Map<string, number>();
  for (const chunk of toChunks(models)) {
    const rows = await tx
      .insert(tbAiModels)
      .values(
        chunk.map((m) => ({
          modelKey: m.modelKey,
          provider: m.provider,
          mode: m.mode,
          maxInputTokens: m.maxInputTokens,
          maxOutputTokens: m.maxOutputTokens,
          deprecationDate: m.deprecationDate,
          firstSeenAt: sql`now()`,
          lastSeenAt: sql`now()`,
        })),
      )
      .onConflictDoUpdate({
        target: tbAiModels.modelKey,
        set: {
          provider: excluded(tbAiModels.provider),
          mode: excluded(tbAiModels.mode),
          maxInputTokens: excluded(tbAiModels.maxInputTokens),
          maxOutputTokens: excluded(tbAiModels.maxOutputTokens),
          deprecationDate: excluded(tbAiModels.deprecationDate),
          lastSeenAt: excluded(tbAiModels.lastSeenAt),
        },
      })
      .returning({ id: tbAiModels.id, modelKey: tbAiModels.modelKey });
    for (const row of rows) idByKey.set(row.modelKey, row.id);
  }

  // 2) 모델별 가장 최근 가격 1행씩.
  const latestRows = await tx
    .selectDistinctOn([tbAiModelPrices.modelId], {
      modelId: tbAiModelPrices.modelId,
      inputUsdPerToken: tbAiModelPrices.inputUsdPerToken,
      outputUsdPerToken: tbAiModelPrices.outputUsdPerToken,
      cacheReadUsdPerToken: tbAiModelPrices.cacheReadUsdPerToken,
      cacheWriteUsdPerToken: tbAiModelPrices.cacheWriteUsdPerToken,
    })
    .from(tbAiModelPrices)
    .orderBy(tbAiModelPrices.modelId, desc(tbAiModelPrices.slotAt));
  const latestById = new Map(latestRows.map((row) => [row.modelId, row]));

  // 3) 가격이 하나도 없는 모델과 직전과 같은 가격은 넣지 않는다.
  const priceRows: (typeof tbAiModelPrices.$inferInsert)[] = [];
  for (const m of models) {
    if (PRICE_KEYS.every((key) => m[key] === null)) continue;
    const modelId = idByKey.get(m.modelKey);
    if (modelId === undefined) {
      throw new Error(`모델 ID 를 받지 못했습니다: ${m.modelKey}`);
    }
    const latest = latestById.get(modelId);
    if (latest && PRICE_KEYS.every((key) => samePrice(latest[key], m[key]))) continue;
    priceRows.push({
      modelId,
      slotAt: run.slotAt,
      runId: run.runId,
      inputUsdPerToken: m.inputUsdPerToken,
      outputUsdPerToken: m.outputUsdPerToken,
      cacheReadUsdPerToken: m.cacheReadUsdPerToken,
      cacheWriteUsdPerToken: m.cacheWriteUsdPerToken,
    });
  }
  for (const chunk of toChunks(priceRows)) {
    await tx.insert(tbAiModelPrices).values(chunk);
  }

  return { modelCount: idByKey.size, priceCount: priceRows.length };
}

// numeric 은 같은 값이라도 글자가 다를 수 있다(원본 "6e-7", DB "0.0000006"). 숫자로 바꿔 비교한다.
function samePrice(a: string | null, b: string | null): boolean {
  if (a === null || b === null) return a === b;
  return Number(a) === Number(b);
}

// 웹 가격표에 보일 모델들의 가장 최근 가격. 가격은 토큰 100만 개당 미국 달러로 바꿔 글자로 돌려준다.
// 가격 행이 하나도 없거나 tb_ai_models 에 없는 키는 빠진다. 그 가격이 없는 칸(캐시 가격이 없는 모델 등)은 null 이다.
// 모델 키는 고유 인덱스로, 가격은 기본키 (model_id, slot_at) 로 찾으므로 가격 기록이 쌓여도 느려지지 않는다.
// provider 는 LiteLLM 의 제공사(litellm_provider)다. 사용량 순위에서 회사가 직접 파는 가격인지 가릴 때 쓴다.
export async function findLatestAiPrices(
  db: Db,
  modelKeys: string[],
): Promise<
  {
    modelKey: string;
    provider: string | null;
    maxInputTokens: number | null;
    inputUsdPerMillion: string | null;
    outputUsdPerMillion: string | null;
    cacheReadUsdPerMillion: string | null;
    cacheWriteUsdPerMillion: string | null;
  }[]
> {
  return db
    .selectDistinctOn([tbAiModelPrices.modelId], {
      modelKey: tbAiModels.modelKey,
      provider: tbAiModels.provider,
      maxInputTokens: tbAiModels.maxInputTokens,
      inputUsdPerMillion: perMillion(tbAiModelPrices.inputUsdPerToken),
      outputUsdPerMillion: perMillion(tbAiModelPrices.outputUsdPerToken),
      cacheReadUsdPerMillion: perMillion(tbAiModelPrices.cacheReadUsdPerToken),
      cacheWriteUsdPerMillion: perMillion(tbAiModelPrices.cacheWriteUsdPerToken),
    })
    .from(tbAiModelPrices)
    .innerJoin(tbAiModels, eq(tbAiModels.id, tbAiModelPrices.modelId))
    .where(inArray(tbAiModels.modelKey, modelKeys))
    .orderBy(tbAiModelPrices.modelId, desc(tbAiModelPrices.slotAt));
}

// 토큰 1개당 가격 칸을 100만 개당으로 바꾸는 식. 곱셈을 DB 의 numeric 으로 해서 0.0000006 도 소수 오차 없이 0.6 이 된다.
// 드라이버는 numeric 결과를 글자로 돌려준다(drizzle-orm postgres/client 의 decode).
function perMillion(column: AnyColumn) {
  return sql<string | null>`${column} * 1000000`;
}

// 수집기가 넘기는 모델 일별 사용량 하나. 날짜는 YYYY-MM-DD 이고, 모델 이름은 OpenRouter 원본 그대로다.
// 토큰 수는 bigint 칸에 원본 글자 그대로 넣으므로 문자열이다.
export type AiDailyTokensInput = {
  usageDate: string;
  modelSlug: string;
  totalTokens: string;
};

// 받은 날짜들의 행을 받은 내용과 같게 맞춘다. 수집기가 한 트랜잭션 안에서 부른다.
// 새 행은 넣고, 토큰 수가 바뀐 행은 값과 실행 ID 를 고치고, 그 날짜에 있었지만 이번에 빠진 모델(순위 밖으로 밀린 모델)의 행은 지운다.
// 받지 않은 날짜의 행은 건드리지 않는다. 넣거나 바뀐 행 수와 지운 행 수를 돌려준다.
export async function replaceAiDailyTokens(
  tx: Tx,
  rows: AiDailyTokensInput[],
  runId: number,
): Promise<{ changed: number; deleted: number }> {
  let changed = 0;
  for (const chunk of toChunks(rows)) {
    const changedRows = await tx
      .insert(tbAiModelDailyTokens)
      .values(
        chunk.map((r) => ({
          usageDate: r.usageDate,
          modelSlug: r.modelSlug,
          totalTokens: r.totalTokens,
          runId,
        })),
      )
      .onConflictDoUpdate({
        target: [tbAiModelDailyTokens.usageDate, tbAiModelDailyTokens.modelSlug],
        set: {
          totalTokens: excluded(tbAiModelDailyTokens.totalTokens),
          runId: excluded(tbAiModelDailyTokens.runId),
        },
        // 토큰 수가 같으면 건드리지 않으므로 run_id 는 그 값을 마지막으로 넣거나 바꾼 실행을 가리킨다.
        setWhere: ne(tbAiModelDailyTokens.totalTokens, excluded(tbAiModelDailyTokens.totalTokens)),
      })
      .returning({ modelSlug: tbAiModelDailyTokens.modelSlug });
    changed += changedRows.length;
  }

  // 날짜마다 그날 받은 모델 말고는 지운다. 기본키 (usage_date, model_slug) 앞부분으로 그날 행만 찾는다.
  // 날짜별로 묶은 목록은 비어 있지 않으므로 NOT IN 목록도 비지 않는다.
  let deleted = 0;
  for (const [usageDate, dayRows] of Map.groupBy(rows, (r) => r.usageDate)) {
    const deletedRows = await tx
      .delete(tbAiModelDailyTokens)
      .where(
        and(
          eq(tbAiModelDailyTokens.usageDate, usageDate),
          notInArray(
            tbAiModelDailyTokens.modelSlug,
            dayRows.map((r) => r.modelSlug),
          ),
        ),
      )
      .returning({ modelSlug: tbAiModelDailyTokens.modelSlug });
    deleted += deletedRows.length;
  }
  return { changed, deleted };
}

// 웹 사용량 순위에 쓸 모델별 토큰 합계. 저장된 마지막 날짜(end)부터 거꾸로 days 일(start ~ end, 양끝 포함)을 더한다.
// 받은 이름 그대로 묶으므로 other 와 :free 도 들어 있다. 행이 하나도 없으면 null 이다.
export async function findAiTokenTotals(
  db: Db,
  days: number,
): Promise<{
  start: string;
  end: string;
  rows: { modelSlug: string; totalTokens: string }[];
} | null> {
  // 마지막 날짜는 기본키 (usage_date, model_slug) 를 거꾸로 읽어 바로 찾는다.
  const [latest] = await db
    .select({ usageDate: tbAiModelDailyTokens.usageDate })
    .from(tbAiModelDailyTokens)
    .orderBy(desc(tbAiModelDailyTokens.usageDate))
    .limit(1);
  if (latest === undefined) return null;

  const end = latest.usageDate;
  const start = daysBefore(end, days - 1);
  // bigint 의 sum 은 numeric 이므로 드라이버가 글자로 돌려준다(perMillion 과 같다).
  const rows = await db
    .select({
      modelSlug: tbAiModelDailyTokens.modelSlug,
      totalTokens: sql<string>`sum(${tbAiModelDailyTokens.totalTokens})`,
    })
    .from(tbAiModelDailyTokens)
    .where(gte(tbAiModelDailyTokens.usageDate, start))
    .groupBy(tbAiModelDailyTokens.modelSlug);
  return { start, end, rows };
}

// YYYY-MM-DD 의 days 일 전 날짜. 시각이 없는 날짜라 UTC 로 계산해 하루 밀리지 않게 한다.
function daysBefore(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString().slice(0, 10);
}

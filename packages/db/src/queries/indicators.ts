import { asc, desc, eq, ne, sql } from "drizzle-orm";
import { toChunks } from "../chunks.ts";
import type { Db, Tx } from "../client.ts";
import type { INDICATOR_SOURCES } from "../schema/indicators.ts";
import { tbIndicatorDailyValues, tbIndicators } from "../schema/indicators.ts";
import { excluded } from "../upsert.ts";

// 지표 출처("koreaexim" | "eia").
export type IndicatorSource = (typeof INDICATOR_SOURCES)[number];

// 수집기가 넘기는 날짜별 값 하나. 날짜는 YYYY-MM-DD 이고, 값은 numeric 칸에 넣으므로 문자열이다.
export type DailyValueInput = {
  indicatorId: number;
  valueDate: string;
  value: string;
};

// 출처에 등록된 지표 목록. 수집기는 여기 나온 지표만 받아 온다. 새 지표는 tb_indicators 시드로 더한다.
export async function findIndicatorsBySource(
  db: Db,
  source: IndicatorSource,
): Promise<{ id: number; sourceKey: string }[]> {
  return db
    .select({ id: tbIndicators.id, sourceKey: tbIndicators.sourceKey })
    .from(tbIndicators)
    .where(eq(tbIndicators.source, source))
    .orderBy(asc(tbIndicators.id));
}

// 날짜별 값을 넣거나 고친다. 이미 있는 값과 같으면 건드리지 않고, 다르면 값과 실행 ID 를 바꾼다.
// 그래서 run_id 는 그 값을 마지막으로 넣거나 바꾼 실행을 가리킨다. 넣거나 바꾼 행 수를 돌려준다.
// 지난 기간을 채울 때는 수만 건이 오므로 나눠 넣는다. 빈 배열이면 아무것도 하지 않고 0 을 돌려준다.
export async function upsertDailyValues(
  tx: Tx,
  values: DailyValueInput[],
  runId: number,
): Promise<number> {
  let changed = 0;
  for (const chunk of toChunks(values)) {
    const rows = await tx
      .insert(tbIndicatorDailyValues)
      .values(
        chunk.map((v) => ({
          indicatorId: v.indicatorId,
          valueDate: v.valueDate,
          value: v.value,
          runId,
        })),
      )
      .onConflictDoUpdate({
        target: [tbIndicatorDailyValues.indicatorId, tbIndicatorDailyValues.valueDate],
        set: {
          value: excluded(tbIndicatorDailyValues.value),
          runId: excluded(tbIndicatorDailyValues.runId),
        },
        // numeric 끼리 비교하므로 91.8 과 91.80 은 같은 값으로 본다. 같으면 돌려받는 행도 없다.
        setWhere: ne(tbIndicatorDailyValues.value, excluded(tbIndicatorDailyValues.value)),
      })
      .returning({ indicatorId: tbIndicatorDailyValues.indicatorId });
    changed += rows.length;
  }
  return changed;
}

// 지표마다 가장 최근 값 count 개. 웹 카드가 마지막 값과 그 전 값의 차이를 보여 줄 때 쓴다.
// 지표 순서(id), 같은 지표 안에서는 최근 날짜부터 돌려준다. 값이 하나도 없는 지표는 빠진다.
// 지표마다 기본키 (indicator_id, value_date) 를 뒤에서부터 count 행만 읽으므로 값이 쌓여도 느려지지 않는다.
export async function findLatestDailyValues(
  db: Db,
  count: number,
): Promise<{ code: string; valueDate: string; value: string }[]> {
  const latest = db
    .select({ valueDate: tbIndicatorDailyValues.valueDate, value: tbIndicatorDailyValues.value })
    .from(tbIndicatorDailyValues)
    .where(eq(tbIndicatorDailyValues.indicatorId, tbIndicators.id))
    .orderBy(desc(tbIndicatorDailyValues.valueDate))
    .limit(count)
    .as("latest");
  return db
    .select({ code: tbIndicators.code, valueDate: latest.valueDate, value: latest.value })
    .from(tbIndicators)
    .innerJoinLateral(latest, sql`true`)
    .orderBy(asc(tbIndicators.id), desc(latest.valueDate));
}

// 지표 하나의 날짜별 값 전부를 오래된 날짜부터 돌려준다. 웹 차트가 쓴다. 없는 코드면 빈 배열이다.
export async function findDailyValuesByCode(
  db: Db,
  code: string,
): Promise<{ valueDate: string; value: string }[]> {
  return db
    .select({ valueDate: tbIndicatorDailyValues.valueDate, value: tbIndicatorDailyValues.value })
    .from(tbIndicatorDailyValues)
    .innerJoin(tbIndicators, eq(tbIndicators.id, tbIndicatorDailyValues.indicatorId))
    .where(eq(tbIndicators.code, code))
    .orderBy(asc(tbIndicatorDailyValues.valueDate));
}

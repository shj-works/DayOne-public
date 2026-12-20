import { and, count, desc, DrizzleQueryError, eq } from "drizzle-orm";
import type { Db } from "../client.ts";
import type { SAVED_CALCULATORS } from "../schema/saved-calculations.ts";
import { tbSavedCalculations } from "../schema/saved-calculations.ts";

// 저장할 수 있는 계산기 이름. 목록은 schema/saved-calculations.ts 의 SAVED_CALCULATORS 에 있다.
export type SavedCalculator = (typeof SAVED_CALCULATORS)[number];

// 화면에 돌려주는 저장 한 건. 회원 ID 와 생성 정보는 화면에서 쓰지 않으므로 뺀다.
export type SavedCalculation = {
  id: number;
  calculator: SavedCalculator;
  name: string;
  query: string;
  updatedAt: Date;
};

// 저장과 고치기의 결과. 이름이 겹치거나 고칠 행이 없으면 이유를 돌려주고, 그 밖의 DB 오류는 그대로 던진다.
export type SavedInsertResult =
  | { ok: true; item: SavedCalculation }
  | { ok: false; reason: "duplicate-name" };

export type SavedUpdateResult =
  | { ok: true; item: SavedCalculation }
  | { ok: false; reason: "duplicate-name" | "not-found" };

const savedColumns = {
  id: tbSavedCalculations.id,
  calculator: tbSavedCalculations.calculator,
  name: tbSavedCalculations.name,
  query: tbSavedCalculations.query,
  updatedAt: tbSavedCalculations.updatedAt,
};

// 아래 함수는 모두 회원 ID 를 조건에 넣는다. 그래서 다른 회원의 행은 읽지도 고치지도 못한다.

// 회원이 한 계산기에 저장한 목록. 최근에 저장하거나 고친 것부터 보인다.
export async function findSavedCalculations(
  db: Db,
  userId: string,
  calculator: SavedCalculator,
): Promise<SavedCalculation[]> {
  return db
    .select(savedColumns)
    .from(tbSavedCalculations)
    .where(byUserAndCalculator(userId, calculator))
    .orderBy(desc(tbSavedCalculations.updatedAt), desc(tbSavedCalculations.id));
}

// 회원이 한 계산기에 저장한 개수. 저장 API 가 개수 한도를 볼 때 쓴다.
export async function countSavedCalculations(
  db: Db,
  userId: string,
  calculator: SavedCalculator,
): Promise<number> {
  const rows = await db
    .select({ value: count() })
    .from(tbSavedCalculations)
    .where(byUserAndCalculator(userId, calculator));
  return rows[0]?.value ?? 0;
}

// 새로 저장한다. 같은 계산기에 같은 이름이 이미 있으면 duplicate-name 을 돌려준다.
export async function insertSavedCalculation(
  db: Db,
  values: { userId: string; calculator: SavedCalculator; name: string; query: string },
): Promise<SavedInsertResult> {
  try {
    const [item] = await db.insert(tbSavedCalculations).values(values).returning(savedColumns);
    return { ok: true, item };
  } catch (error) {
    if (isDuplicateName(error)) return { ok: false, reason: "duplicate-name" };
    throw error;
  }
}

// 이름이나 주소 문자열을 고친다. 수정 시각과 수정 주체는 auditColumns 의 $onUpdate 가 채운다.
// 없는 ID 거나 다른 회원의 행이면 not-found, 바꾼 이름이 겹치면 duplicate-name 을 돌려준다.
export async function updateSavedCalculation(
  db: Db,
  userId: string,
  id: number,
  changes: { name?: string; query?: string },
): Promise<SavedUpdateResult> {
  try {
    const rows = await db
      .update(tbSavedCalculations)
      .set(changes)
      .where(byUserAndId(userId, id))
      .returning(savedColumns);
    const item = rows[0];
    return item ? { ok: true, item } : { ok: false, reason: "not-found" };
  } catch (error) {
    if (isDuplicateName(error)) return { ok: false, reason: "duplicate-name" };
    throw error;
  }
}

// 지운다. 회원의 행을 지웠으면 true, 없는 ID 거나 다른 회원의 행이면 false 다.
export async function deleteSavedCalculation(db: Db, userId: string, id: number): Promise<boolean> {
  const rows = await db
    .delete(tbSavedCalculations)
    .where(byUserAndId(userId, id))
    .returning({ id: tbSavedCalculations.id });
  return rows.length > 0;
}

function byUserAndCalculator(userId: string, calculator: SavedCalculator) {
  return and(
    eq(tbSavedCalculations.userId, userId),
    eq(tbSavedCalculations.calculator, calculator),
  );
}

function byUserAndId(userId: string, id: number) {
  return and(eq(tbSavedCalculations.userId, userId), eq(tbSavedCalculations.id, id));
}

// 유일 제약 위반(Postgres 오류 코드 23505)인지 본다. 이 표의 유일 제약은 회원.계산기.이름 하나뿐이고
// ID 는 DB 가 매기므로, 위반이면 이름이 겹친 것이다. Drizzle 은 DB 오류를 DrizzleQueryError 로 감싸고 원래 오류를 cause 에 둔다.
function isDuplicateName(error: unknown): boolean {
  return (
    error instanceof DrizzleQueryError &&
    error.cause !== undefined &&
    "code" in error.cause &&
    error.cause.code === "23505"
  );
}

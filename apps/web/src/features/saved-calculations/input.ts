import type { SavedCalculator } from "@dayone/db/queries/saved-calculations";
import {
  SAVED_CALCULATORS,
  SAVED_NAME_MAX_LENGTH,
  SAVED_QUERY_MAX_LENGTH,
} from "@dayone/db/schema";

// 계산 저장 API 의 입력 검사. 맞으면 쓸 값을, 틀리면 null 을 돌려주고 API 는 null 을 invalid-input 으로 답한다.
// 글자 수 한도는 표의 검사 제약과 같은 상수를 쓰고, 표의 char_length 처럼 글자(코드 포인트) 단위로 센다.

// 회원 한 명이 계산기 하나에 저장할 수 있는 개수. 표에는 제약이 없고 저장 API 가 지킨다.
export const SAVED_PER_CALCULATOR_LIMIT = 50;

// 표의 id 는 integer 라서 이보다 큰 수로 찾으면 DB 오류가 난다.
const INTEGER_MAX = 2147483647;

export type SavedCreateInput = { calculator: SavedCalculator; name: string; query: string };

export type SavedUpdateInput = { name?: string; query?: string };

// 요청 본문을 JSON 으로 읽는다. JSON 이 아니면 undefined 를 돌려주고, 아래 본문 검사에서 걸러진다.
export async function readJsonBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return undefined;
  }
}

// 계산기 이름. 주소의 ?calculator= 값이나 본문의 calculator 값이다.
export function parseCalculator(value: unknown): SavedCalculator | null {
  return SAVED_CALCULATORS.find((calculator) => calculator === value) ?? null;
}

// 저장 ID. 주소 /api/calculations/[id] 의 [id] 값이다.
export function parseId(value: string): number | null {
  if (!/^[1-9]\d{0,9}$/.test(value)) return null;
  const id = Number(value);
  return id <= INTEGER_MAX ? id : null;
}

// 새로 저장할 때의 본문 { calculator, name, query }.
export function parseCreateBody(body: unknown): SavedCreateInput | null {
  if (!isRecord(body)) return null;
  const calculator = parseCalculator(body.calculator);
  const name = parseName(body.name);
  const query = parseQuery(body.query);
  if (calculator === null || name === null || query === null) return null;
  return { calculator, name, query };
}

// 고칠 때의 본문 { name?, query? }. 둘 중 하나는 있어야 하고, 계산기는 바꿀 수 없다.
export function parseUpdateBody(body: unknown): SavedUpdateInput | null {
  if (!isRecord(body)) return null;
  const changes: SavedUpdateInput = {};
  if (body.name !== undefined) {
    const name = parseName(body.name);
    if (name === null) return null;
    changes.name = name;
  }
  if (body.query !== undefined) {
    const query = parseQuery(body.query);
    if (query === null) return null;
    changes.query = query;
  }
  return changes.name === undefined && changes.query === undefined ? null : changes;
}

// 이름. 앞뒤 공백을 지운 뒤 1~50자다.
function parseName(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const name = value.trim();
  const length = charLength(name);
  return length >= 1 && length <= SAVED_NAME_MAX_LENGTH ? name : null;
}

// 주소 문자열. 계산기 주소의 ? 뒤 문자열이고, 값을 모두 기본값으로 두면 빈 문자열이다. 500자 이하다.
function parseQuery(value: unknown): string | null {
  if (typeof value !== "string") return null;
  return charLength(value) <= SAVED_QUERY_MAX_LENGTH ? value : null;
}

// 글자 수. JS 의 length 는 이모지처럼 코드 포인트 하나가 둘로 나뉜 글자를 2로 세므로 코드 포인트로 센다.
function charLength(value: string): number {
  return [...value].length;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

import {
  countSavedCalculations,
  findSavedCalculations,
  insertSavedCalculation,
} from "@dayone/db/queries/saved-calculations";
import { errorResponse } from "@/features/saved-calculations/errors";
import {
  parseCalculator,
  parseCreateBody,
  readJsonBody,
  SAVED_PER_CALCULATOR_LIMIT,
} from "@/features/saved-calculations/input";
import { getDb } from "@/lib/db";
import { checkApprovedMember } from "@/lib/member";

// 계산 저장 API 의 목록과 저장. 승인된 회원만 쓰고, 회원 자기 것만 읽고 쓴다. 한 건 고치기와 지우기는 [id]/route.ts 에 있다.
// GET  /api/calculations?calculator=ai-cost  목록. 최근에 저장하거나 고친 것부터 { items } 로 답한다.
// POST /api/calculations  본문 { calculator, name, query }. 저장한 한 건을 201 과 { item } 으로 답한다.
// 오류는 { error: 코드 } 로 답한다(features/saved-calculations/errors.ts).

export async function GET(request: Request) {
  const member = await checkApprovedMember(request.headers);
  if (!member.ok) return errorResponse(member.error);

  const calculator = parseCalculator(new URL(request.url).searchParams.get("calculator"));
  if (calculator === null) return errorResponse("invalid-input");

  const items = await findSavedCalculations(getDb(), member.userId, calculator);
  return Response.json({ items });
}

export async function POST(request: Request) {
  const member = await checkApprovedMember(request.headers);
  if (!member.ok) return errorResponse(member.error);

  const input = parseCreateBody(await readJsonBody(request));
  if (input === null) return errorResponse("invalid-input");

  // 개수 한도. 같은 회원의 저장 요청이 동시에 겹치면 한도를 조금 넘을 수 있지만, 막으려고 잠금을 둘 만한 일은 아니다.
  const db = getDb();
  const savedCount = await countSavedCalculations(db, member.userId, input.calculator);
  if (savedCount >= SAVED_PER_CALCULATOR_LIMIT) return errorResponse("limit-reached");

  const result = await insertSavedCalculation(db, { userId: member.userId, ...input });
  if (!result.ok) return errorResponse(result.reason);
  return Response.json({ item: result.item }, { status: 201 });
}

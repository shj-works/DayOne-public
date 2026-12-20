import {
  deleteSavedCalculation,
  updateSavedCalculation,
} from "@dayone/db/queries/saved-calculations";
import { errorResponse } from "@/features/saved-calculations/errors";
import { parseId, parseUpdateBody, readJsonBody } from "@/features/saved-calculations/input";
import { getDb } from "@/lib/db";
import { checkApprovedMember } from "@/lib/member";

// 계산 저장 API 의 한 건 고치기와 지우기. 목록과 저장은 ../route.ts 에 있다.
// PATCH  /api/calculations/12  본문 { name?, query? }. 고친 한 건을 { item } 으로 답한다.
// DELETE /api/calculations/12  지우고 204 로 답한다.
// 숫자가 아닌 ID, 없는 ID, 다른 회원의 ID 는 모두 not-found 로 답해서 남의 저장이 있는지 알 수 없게 한다.

export async function PATCH(request: Request, ctx: RouteContext<"/api/calculations/[id]">) {
  const member = await checkApprovedMember(request.headers);
  if (!member.ok) return errorResponse(member.error);

  const id = parseId((await ctx.params).id);
  if (id === null) return errorResponse("not-found");

  const changes = parseUpdateBody(await readJsonBody(request));
  if (changes === null) return errorResponse("invalid-input");

  const result = await updateSavedCalculation(getDb(), member.userId, id, changes);
  if (!result.ok) return errorResponse(result.reason);
  return Response.json({ item: result.item });
}

export async function DELETE(request: Request, ctx: RouteContext<"/api/calculations/[id]">) {
  const member = await checkApprovedMember(request.headers);
  if (!member.ok) return errorResponse(member.error);

  const id = parseId((await ctx.params).id);
  if (id === null) return errorResponse("not-found");

  const deleted = await deleteSavedCalculation(getDb(), member.userId, id);
  return deleted ? new Response(null, { status: 204 }) : errorResponse("not-found");
}

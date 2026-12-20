import "server-only";
import { getAuth } from "@/lib/auth";

// 요청을 보낸 사람이 운영자가 승인한 회원인지 본다. 계산 저장처럼 승인된 회원만 쓰는 기능이 요청 머리(쿠키)로 확인할 때 쓴다.
// 로그인하지 않았으면 unauthorized, 로그인했지만 승인 전(pending)이거나 막혔으면(blocked) not-approved 다.
// 세션은 쿠키 캐시 없이 매번 DB(tb_sessions, tb_users)에서 읽으므로, 운영자가 승인 상태를 바꾸면 다음 요청부터 맞는다.
export type MemberCheck =
  | { ok: true; userId: string }
  | { ok: false; error: "unauthorized" | "not-approved" };

export async function checkApprovedMember(headers: Headers): Promise<MemberCheck> {
  const session = await getAuth().api.getSession({ headers });
  if (!session) return { ok: false, error: "unauthorized" };
  if (session.user.approvalStatus !== "approved") return { ok: false, error: "not-approved" };
  return { ok: true, userId: session.user.id };
}

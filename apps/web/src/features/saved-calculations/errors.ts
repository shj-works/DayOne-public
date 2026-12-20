// 계산 저장 API 의 오류 코드와 HTTP 상태. 응답 본문은 { error: 코드 } 이고, 화면은 이 코드로 네 언어 문구를 고른다.
export const SAVED_ERROR_STATUSES = {
  "invalid-input": 400,
  unauthorized: 401,
  "not-approved": 403,
  "not-found": 404,
  "duplicate-name": 409,
  "limit-reached": 409,
} as const;

export type SavedErrorCode = keyof typeof SAVED_ERROR_STATUSES;

export function errorResponse(code: SavedErrorCode): Response {
  return Response.json({ error: code }, { status: SAVED_ERROR_STATUSES[code] });
}

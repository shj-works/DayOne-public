// 외부 응답을 검사하는 공통 함수. sources/ 의 출처별 파일이 함께 쓴다.

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// YYYY-MM-DD 이면서 달력에 있는 날짜만 받는다.
// 2025-02-30 처럼 없는 날짜는 Date 가 다음 달로 넘겨 버리므로, 다시 글자로 바꿔 원래 값과 같은지 본다.
export function toDate(value: unknown): string | null {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const parsed = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString().slice(0, 10) === value ? value : null;
}

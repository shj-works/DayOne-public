// OpenRouter 데이터 API 에서 모델별 일별 사용량 순위(rankings-daily)를 받는다.
// 데이터 라이선스가 CC BY 4.0 이므로 사이트에 출처(OpenRouter)와 라이선스를 밝히고, 30일 합계로 가공했다고 적는다.
// OpenRouter 이용 약관은 사이트와 서비스 정보를 긁어 가는 것을 막으므로, 이 데이터 API 말고 다른 정보(모델 목록 등)는 받지 않는다.
// 크레딧을 충전하지 않은 키로도 받아진다(2026-12-03 실측). 한도는 키당 분당 30회, 계정당 하루 500회다.
import type { AiDailyTokensInput } from "@dayone/db/queries/ai";
import { isRecord, toDate } from "../parse.ts";

const BASE_URL = "https://openrouter.ai/api/v1/datasets/rankings-daily";

// 30일치(약 1500행)가 한 번에 오는 작은 응답이다. 응답이 늦어도 작업 전체가 오래 멈추지 않게 끊는다.
const TIMEOUT_MS = 60_000;

// 토큰 수. 원본은 "10346463525225" 같은 숫자 글자다. bigint 칸 한도(약 9.2e18)를 넘지 않게 18자리까지만 받는다.
const TOKENS_PATTERN = /^\d{1,18}$/;

// start 일부터 end 일까지(양끝 포함) 날짜별 사용량 상위 50개 모델과 나머지 합계(other)를 받는다.
// 형식이 틀린 행은 빼고 그 수를 함께 돌려준다.
export async function fetchOpenRouterDailyTokens(
  start: string,
  end: string,
): Promise<{ rows: AiDailyTokensInput[]; skipped: number }> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new Error("OPENROUTER_API_KEY 가 없습니다. apps/collector/.env 를 확인하세요.");
  }
  const params = new URLSearchParams({ start_date: start, end_date: end });

  // 키는 헤더로 보낸다. 오류 메시지에는 주소와 키를 넣지 않는다.
  const res = await fetch(`${BASE_URL}?${params}`, {
    headers: { Authorization: `Bearer ${apiKey}` },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) {
    throw new Error(`OpenRouter 응답 오류: HTTP ${res.status}`);
  }
  const body: unknown = await res.json();
  const data = isRecord(body) ? body["data"] : undefined;
  if (!Array.isArray(data)) {
    throw new Error("OpenRouter 응답에 data 배열이 없습니다.");
  }

  const rows: AiDailyTokensInput[] = [];
  let skipped = 0;
  for (const item of data) {
    const row = isRecord(item) ? toRow(item) : null;
    if (row) {
      rows.push(row);
    } else {
      skipped += 1;
    }
  }
  return { rows, skipped };
}

// 날짜, 모델 이름, 토큰 수 중 하나라도 형식이 틀리면 null 이다.
function toRow(item: Record<string, unknown>): AiDailyTokensInput | null {
  const { date, model_permaslug: modelSlug, total_tokens: totalTokens } = item;
  const usageDate = toDate(date);
  if (usageDate === null || typeof modelSlug !== "string" || modelSlug === "") return null;
  if (typeof totalTokens !== "string" || !TOKENS_PATTERN.test(totalTokens)) return null;
  return { usageDate, modelSlug, totalTokens };
}

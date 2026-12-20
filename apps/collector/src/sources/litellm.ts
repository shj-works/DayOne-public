// LiteLLM 가격표(model_prices_and_context_window.json)를 받아 수집기 형식으로 바꾼다.
// 라이선스는 MIT(enterprise 폴더 제외)이므로 사이트에 출처를 밝힌다.
import type { AiModelInput } from "@dayone/db/queries/ai";
import { isRecord, toDate } from "../parse.ts";

const SOURCE_URL =
  "https://raw.githubusercontent.com/BerriAI/litellm/main/model_prices_and_context_window.json";

// 파일이 5MB 쯤이라 넉넉히 기다린다.
const TIMEOUT_MS = 60_000;

// 맨 앞의 설명용 항목. 값 자리에 설명 글이 들어 있고 모델이 아니다.
const SPEC_KEY = "sample_spec";

// integer 칸의 최댓값.
const INT4_MAX = 2_147_483_647;

export async function fetchLitellmModels(): Promise<AiModelInput[]> {
  const res = await fetch(SOURCE_URL, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok) {
    throw new Error(`LiteLLM 가격표를 받지 못했습니다: HTTP ${res.status}`);
  }
  const body: unknown = await res.json();
  if (!isRecord(body)) {
    throw new Error("LiteLLM 가격표가 JSON 객체가 아닙니다.");
  }

  const models: AiModelInput[] = [];
  for (const [modelKey, entry] of Object.entries(body)) {
    if (modelKey === SPEC_KEY || !isRecord(entry)) continue;
    models.push({
      modelKey,
      provider: toText(entry["litellm_provider"]),
      mode: toText(entry["mode"]),
      maxInputTokens: toInt4(entry["max_input_tokens"]),
      maxOutputTokens: toInt4(entry["max_output_tokens"]),
      deprecationDate: toDate(entry["deprecation_date"]),
      inputUsdPerToken: toPrice(entry["input_cost_per_token"]),
      outputUsdPerToken: toPrice(entry["output_cost_per_token"]),
      cacheReadUsdPerToken: toPrice(entry["cache_read_input_token_cost"]),
      cacheWriteUsdPerToken: toPrice(entry["cache_creation_input_token_cost"]),
    });
  }
  return models;
}

// 아래 변환 함수들은 형식이 틀린 값을 null 로 바꾼다. 항목 하나가 이상해도 수집 전체가 멈추지 않게 하려는 것이다.

function toText(value: unknown): string | null {
  return typeof value === "string" && value !== "" ? value : null;
}

// 0 이상이고 integer 범위 안의 정수만 받는다.
function toInt4(value: unknown): number | null {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= INT4_MAX
    ? value
    : null;
}

// 0 이상인 유한한 숫자만 받는다. numeric 칸에 넣으므로 문자열로 바꾼다. 6e-7 같은 지수 표기도 Postgres 가 받는다.
function toPrice(value: unknown): string | null {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? String(value) : null;
}

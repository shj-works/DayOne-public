// EIA(미국 에너지정보청) API v2 에서 유가 일별 현물가를 받는다.
// 이용 조건상 사이트에 출처(EIA)를 밝히고, EIA 로고를 쓰거나 EIA 가 보증하는 것처럼 보이게 하지 않는다.
import { isRecord, toDate } from "../parse.ts";

const BASE_URL = "https://api.eia.gov/v2/petroleum/pri/spt/data/";

// 같은 요청도 0.2초에 오다가 1분 넘게 걸리기도 하고, 89초 걸려 성공한 적도 있다(2026-12-02 실측). 넉넉히 기다린다.
const TIMEOUT_MS = 180_000;

// 한 번에 받을 수 있는 최대 행 수. 이만큼 왔으면 뒤가 잘렸을 수 있으므로 실패로 본다.
const MAX_ROWS = 5000;

// 음수(2020-04-20 WTI)와 소수를 받는다. 원본은 "91.8" 같은 문자열이다.
const VALUE_PATTERN = /^-?\d+(\.\d+)?$/;

// 일별 현물가 하나. 날짜는 거래일(YYYY-MM-DD)이고, 값은 배럴당 미국 달러를 원본 글자 그대로 둔다.
export type EiaDailyPrice = { seriesId: string; date: string; value: string };

// seriesIds 시리즈의 start 일부터 end 일까지(양끝 포함) 값을 받는다. end 를 주지 않으면 가장 최근 값까지 받는다.
// 형식이 틀린 행은 빼고 그 수를 함께 돌려준다.
export async function fetchEiaDailyPrices(
  seriesIds: string[],
  start: string,
  end?: string,
): Promise<{ prices: EiaDailyPrice[]; skipped: number }> {
  const apiKey = process.env.EIA_API_KEY;
  if (!apiKey) {
    throw new Error("EIA_API_KEY 가 없습니다. apps/collector/.env 를 확인하세요.");
  }
  const params = new URLSearchParams({
    api_key: apiKey,
    frequency: "daily",
    "data[0]": "value",
    start,
    length: String(MAX_ROWS),
  });
  if (end !== undefined) params.set("end", end);
  for (const id of seriesIds) params.append("facets[series][]", id);

  // 주소에 API 키가 들어 있으므로 오류 메시지에 주소를 넣지 않는다.
  const res = await fetch(`${BASE_URL}?${params}`, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok) {
    throw new Error(`EIA 응답 오류: HTTP ${res.status}`);
  }
  const body: unknown = await res.json();
  const response = isRecord(body) ? body["response"] : undefined;
  const data = isRecord(response) ? response["data"] : undefined;
  if (!Array.isArray(data)) {
    throw new Error("EIA 응답에 response.data 배열이 없습니다.");
  }
  // 일부만 저장되지 않도록, 한도만큼 왔으면 실패로 남긴다.
  if (data.length >= MAX_ROWS) {
    throw new Error(`EIA 응답이 ${MAX_ROWS}행이라 뒤가 잘렸을 수 있습니다. 한 번에 받는 기간을 줄여야 합니다.`);
  }

  const prices: EiaDailyPrice[] = [];
  let skipped = 0;
  for (const row of data) {
    const price = isRecord(row) ? toPrice(row) : null;
    if (price) {
      prices.push(price);
    } else {
      skipped += 1;
    }
  }
  return { prices, skipped };
}

// 시리즈 ID, 날짜, 값 중 하나라도 형식이 틀리면 null 이다.
function toPrice(row: Record<string, unknown>): EiaDailyPrice | null {
  const { series, period, value } = row;
  const date = toDate(period);
  if (typeof series !== "string" || series === "" || date === null) return null;
  if (typeof value !== "string" || !VALUE_PATTERN.test(value)) return null;
  return { seriesId: series, date, value };
}

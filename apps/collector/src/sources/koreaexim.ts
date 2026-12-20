// 한국수출입은행 현재환율 API 에서 하루치 원화 환율(매매기준율)을 받는다.
// 공공데이터포털 이용허락범위가 "제한 없음"이다. 호출은 하루 1000회까지다.
import { isRecord } from "../parse.ts";

const BASE_URL = "https://oapi.koreaexim.go.kr/site/program/financial/exchangeJSON";

// 날짜마다 따로 부르므로 한 번에 오래 기다리지 않는다.
const TIMEOUT_MS = 30_000;

// 세 자리마다 쉼표가 들어간 양수. 원본은 "1,333.7" 같은 문자열이다.
const VALUE_PATTERN = /^\d{1,3}(,\d{3})*(\.\d+)?$/;

// result 가 1(성공)이 아닐 때의 뜻. 실패하면 result 만 채워진 행 하나가 온다.
const RESULT_ERRORS = new Map<unknown, string>([
  [2, "요청 종류(data) 코드 오류"],
  [3, "인증키 오류. 키가 파기됐을 수 있으니 재신청이 필요한지 확인하세요"],
  [4, "하루 호출 한도 1000회 초과"],
]);

// date(YYYY-MM-DD) 하루의 curUnits 환율을 통화 코드별로 받는다. 값은 쉼표를 뺀 원본 글자다.
// JPY(100) 처럼 단위가 붙은 통화는 그 단위(100엔) 기준이다.
// 주말.공휴일과 그날 고시(오전 11시 무렵) 전에는 빈 응답이 오므로 rates 도 비어 있다.
// 고시가 있는 날 curUnits 중 빠졌거나 형식이 틀린 통화는 빼고 그 수를 함께 돌려준다.
export async function fetchKoreaeximRates(
  curUnits: string[],
  date: string,
): Promise<{ rates: Map<string, string>; skipped: number }> {
  const apiKey = process.env.KOREAEXIM_API_KEY;
  if (!apiKey) {
    throw new Error("KOREAEXIM_API_KEY 가 없습니다. apps/collector/.env 를 확인하세요.");
  }
  const params = new URLSearchParams({
    authkey: apiKey,
    searchdate: date.replaceAll("-", ""),
    data: "AP01",
  });

  // 주소에 API 키가 들어 있으므로 오류 메시지에 주소를 넣지 않는다.
  const res = await fetch(`${BASE_URL}?${params}`, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok) {
    throw new Error(`수출입은행 응답 오류: HTTP ${res.status}`);
  }
  const body: unknown = await res.json();
  if (!Array.isArray(body)) {
    throw new Error("수출입은행 응답이 배열이 아닙니다.");
  }
  if (body.length === 0) return { rates: new Map(), skipped: 0 };

  const rawValueByUnit = new Map<unknown, unknown>();
  for (const row of body) {
    if (!isRecord(row)) continue;
    const { result, cur_unit: curUnit, deal_bas_r: value } = row;
    if (result !== 1) {
      const reason = RESULT_ERRORS.get(result) ?? "알 수 없는 값";
      throw new Error(`수출입은행 응답 오류: result ${String(result)} (${reason})`);
    }
    rawValueByUnit.set(curUnit, value);
  }

  const rates = new Map<string, string>();
  let skipped = 0;
  for (const curUnit of curUnits) {
    const value = rawValueByUnit.get(curUnit);
    if (typeof value === "string" && VALUE_PATTERN.test(value)) {
      rates.set(curUnit, value.replaceAll(",", ""));
    } else {
      skipped += 1;
    }
  }
  return { rates, skipped };
}

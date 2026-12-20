// AI 모델 사용량 순위 작업. OpenRouter 에서 최근 30일의 날짜별 상위 모델 사용량을 받아, 받은 날짜의 행을 받은 내용과 같게 맞춘다.
// 매번 30일을 통째로 다시 받으므로, OpenRouter 가 지난 날짜 값을 고치거나 그날 순위가 바뀌어도 30일 안이면 다음 실행에서 바로잡힌다.
import { replaceAiDailyTokens } from "@dayone/db/queries/ai";
import type { Job } from "../run-job.ts";
import { kstDateDaysBefore } from "../slot.ts";
import { fetchOpenRouterDailyTokens } from "../sources/openrouter.ts";

// 받는 기간의 마지막 날이 슬롯 날짜의 며칠 전인지.
// OpenRouter 날짜가 UTC 기준인지는 확인하지 못했다. 아침 실행(KST 06:17)은 UTC 로 전날 21:17 이므로,
// KST 와 UTC 어느 기준이든 하루가 다 끝난 날까지만 받도록 2일 전에서 끝낸다.
const END_DAYS_BEFORE = 2;

// 받는 기간(일). 화면이 최근 30일을 합산하므로 그만큼 받는다. 30일치가 한 번의 호출로 온다(2026-12-03 실측 1530행).
const WINDOW_DAYS = 30;

export const aiUsageJob: Job = {
  async collect(ctx) {
    const end = kstDateDaysBefore(ctx.slotAt, END_DAYS_BEFORE);
    const start = kstDateDaysBefore(ctx.slotAt, END_DAYS_BEFORE + WINDOW_DAYS - 1);
    ctx.countApiCall();
    const { rows, skipped } = await fetchOpenRouterDailyTokens(start, end);
    // 하루에 51행(상위 50개와 other)씩 오므로, 하나도 없으면 출처 쪽 문제로 보고 실패로 남긴다.
    if (rows.length === 0) {
      throw new Error(`OpenRouter 에서 ${start} ~ ${end} 사용량을 하나도 받지 못했습니다.`);
    }

    return async (tx) => {
      const { changed, deleted } = await replaceAiDailyTokens(tx, rows, ctx.runId);
      const days = new Set(rows.map((r) => r.usageDate)).size;
      return `${start} ~ ${end} 중 ${days}일 ${rows.length}행, 넣거나 바뀐 행 ${changed}건, 순위에서 빠져 지운 행 ${deleted}건, 형식 오류로 뺀 행 ${skipped}건`;
    };
  },
};

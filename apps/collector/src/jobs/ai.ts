// AI 모델 가격 작업. LiteLLM 가격표를 한 번 받아 모델 목록을 갱신하고, 값이 바뀐 가격만 새로 남긴다.
import { saveAiSnapshot } from "@dayone/db/queries/ai";
import type { Job } from "../run-job.ts";
import { fetchLitellmModels } from "../sources/litellm.ts";

export const aiJob: Job = {
  async collect(ctx) {
    ctx.countApiCall();
    const models = await fetchLitellmModels();
    return async (tx) => {
      const run = { runId: ctx.runId, slotAt: ctx.slotAt };
      const { modelCount, priceCount } = await saveAiSnapshot(tx, models, run);
      return `모델 ${modelCount}개 갱신, 바뀐 가격 ${priceCount}건 추가`;
    };
  },
};

// 첫 화면 AI 사용량 묶음의 계산. 회사 점유율 원형 차트의 조각과 모델 순위 목록의 줄을 만들고 색을 정한다.
// DB 와 화면에 묶이지 않는 함수만 둔다. 데이터는 가격표 화면과 같은 getAiUsageRanking 결과를 쓴다.
import type { AiUsageRanking } from "./data";
import { usageCompanyId } from "./usage-match";

// 원형 차트에 따로 보이는 회사 수. 나머지는 기타 한 조각으로 묶는다(조각은 기타까지 6개 이하).
export const TOP_COMPANIES = 5;

// 순위 목록에 보이는 모델 수.
export const TOP_MODELS = 10;

// 조각 하나의 색. stroke 는 원형 차트의 고리, dot 은 범례와 순위 목록의 점에 쓴다.
// Tailwind 가 소스에서 클래스 이름을 그대로 찾아야 하므로 이어 붙이지 않고 통째로 적는다. 값은 globals.css 의 --chart-* 다.
export type SliceColor = { stroke: string; dot: string };

// 사용량 1위부터 5위 회사의 색. 이 순서로 놓아야 이웃한 조각끼리 색약에서도 구별된다(dataviz 기본 팔레트 검증 순서).
// 회사마다 색을 고정하면 아무 두 회사나 이웃할 수 있어 구별되는 색이 3개뿐이라, 순위 자리마다 색을 둔다.
const RANK_COLORS: readonly SliceColor[] = [
  { stroke: "stroke-chart-1", dot: "bg-chart-1" },
  { stroke: "stroke-chart-2", dot: "bg-chart-2" },
  { stroke: "stroke-chart-3", dot: "bg-chart-3" },
  { stroke: "stroke-chart-4", dot: "bg-chart-4" },
  { stroke: "stroke-chart-5", dot: "bg-chart-5" },
];

// 기타 조각과, 5위 안에 들지 못한 회사 모델의 색(회색).
const OTHER_COLOR: SliceColor = { stroke: "stroke-chart-other", dot: "bg-chart-other" };

// 원형 차트 조각 하나. companyId 가 null 이면 기타(5위 밖 회사와 other 행)다. share 는 전체 대비 비중(0~1)이다.
export type CompanySlice = { companyId: string | null; share: number; color: SliceColor };

// 순위 목록 한 줄. ratio 는 1위 모델 대비 사용량(0~1)으로 막대 길이에 쓴다.
export type TopModel = { modelId: string; share: number; ratio: number; color: SliceColor };

export type UsageOverview = { slices: CompanySlice[]; models: TopModel[] };

export function buildUsageOverview(ranking: AiUsageRanking): UsageOverview {
  const top = ranking.companies.slice(0, TOP_COMPANIES);
  const colorByCompany = new Map<string | null, SliceColor>(
    top.map((company, index) => [company.companyId, RANK_COLORS[index]]),
  );
  const slices: CompanySlice[] = top.map((company, index) => ({
    companyId: company.companyId,
    share: company.share,
    color: RANK_COLORS[index],
  }));
  // 기타는 비중을 더해 빼지 않고 토큰 수로 뺀다. 정수끼리라 남는 것이 없으면 정확히 0 이 된다.
  const restTokens = ranking.totalTokens - top.reduce((sum, company) => sum + company.tokens, 0);
  if (restTokens > 0) {
    slices.push({ companyId: null, share: restTokens / ranking.totalTokens, color: OTHER_COLOR });
  }

  const rows = ranking.rows.slice(0, TOP_MODELS);
  const maxTokens = rows[0]?.tokens ?? 0;
  const models = rows.map((row) => ({
    modelId: row.modelId,
    share: row.share,
    ratio: row.tokens / maxTokens,
    color: colorByCompany.get(usageCompanyId(row.modelId)) ?? OTHER_COLOR,
  }));
  return { slices, models };
}

// 회사 앞머리의 표시 이름. 여기 없는 회사는 앞머리를 그대로 보인다.
const COMPANY_NAMES = new Map<string, string>([
  ["amazon", "Amazon"],
  ["anthropic", "Anthropic"],
  ["baidu", "Baidu"],
  ["cohere", "Cohere"],
  ["deepseek", "DeepSeek"],
  ["google", "Google"],
  ["inclusionai", "inclusionAI"],
  ["liquid", "Liquid AI"],
  ["meta", "Meta"],
  ["minimax", "MiniMax"],
  ["mistralai", "Mistral"],
  ["moonshotai", "Moonshot AI"],
  ["nvidia", "NVIDIA"],
  ["openai", "OpenAI"],
  ["perplexity", "Perplexity"],
  ["qwen", "Qwen"],
  ["stepfun", "StepFun"],
  ["tencent", "Tencent"],
  ["upstage", "Upstage"],
  ["x-ai", "xAI"],
  ["xiaomi", "Xiaomi"],
  ["z-ai", "Z.ai"],
]);

export function companyName(companyId: string): string {
  return COMPANY_NAMES.get(companyId) ?? companyId;
}

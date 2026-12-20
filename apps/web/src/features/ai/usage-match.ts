// OpenRouter 사용량 순위의 모델 이름을 다루는 규칙. 순위표에 넣을지, 어느 회사의 행인지, 날짜 꼬리만 다른 이름을 어떻게 묶을지,
// LiteLLM 가격표의 어느 키(tb_ai_models.model_key)와 이을지를 정한다. DB 와 화면에 묶이지 않는 함수만 둔다.

// 51위 아래 모델을 모두 합친 행의 이름. 순위표에는 넣지 않고 비중의 분모에만 더한다.
const OTHER_SLUG = "other";

// 무료로 쓰는 변형의 꼬리. 가격을 비교할 모델이 아니므로 순위표에서 뺀다.
const FREE_SUFFIX = ":free";

// 이름 끝의 날짜 꼬리(-20261017). OpenRouter 는 같은 모델을 버전 날짜마다 다른 이름으로 주므로 떼고 하나로 묶는다.
const DATE_TAIL = /-\d{8}$/;

// 순위표에 넣는 행인지. other 와 :free 는 빼지만 비중의 분모에는 더한다.
export function isRankedSlug(slug: string): boolean {
  return slug !== OTHER_SLUG && !slug.endsWith(FREE_SUFFIX);
}

// 순위표에 보이는 모델 이름. 날짜 꼬리만 다른 이름은 같은 이름이 되어 사용량이 합쳐진다.
export function usageModelId(slug: string): string {
  return slug.replace(DATE_TAIL, "");
}

// 행의 회사 앞머리(deepseek/deepseek-v4-pro-20260813 의 deepseek). :free 변형도 그 회사의 행이다.
// 이름에 / 가 없는 행(other)은 회사를 알 수 없으므로 null 이다.
export function usageCompanyId(slug: string): string | null {
  const slash = slug.indexOf("/");
  return slash < 0 ? null : slug.slice(0, slash);
}

// OpenRouter 이름의 회사 앞머리마다, LiteLLM 에서 그 회사가 직접 파는 가격의 제공사(litellm_provider)와 키 앞머리.
// 여기 없는 회사는 다른 업체가 대신 파는 가격만 있으므로 공식 가격을 잇지 않는다.
type Maker = { provider: string; keyPrefix: string };

const MAKERS = new Map<string, Maker>([
  ["openai", { provider: "openai", keyPrefix: "" }],
  ["anthropic", { provider: "anthropic", keyPrefix: "" }],
  ["google", { provider: "gemini", keyPrefix: "gemini/" }],
  ["x-ai", { provider: "xai", keyPrefix: "xai/" }],
  ["deepseek", { provider: "deepseek", keyPrefix: "deepseek/" }],
  ["mistralai", { provider: "mistral", keyPrefix: "mistral/" }],
  ["qwen", { provider: "dashscope", keyPrefix: "dashscope/" }],
  ["z-ai", { provider: "zai", keyPrefix: "zai/" }],
  ["moonshotai", { provider: "moonshot", keyPrefix: "moonshot/" }],
  ["minimax", { provider: "minimax", keyPrefix: "minimax/" }],
  ["cohere", { provider: "cohere_chat", keyPrefix: "" }],
  ["perplexity", { provider: "perplexity", keyPrefix: "perplexity/" }],
  ["tencent", { provider: "tencent", keyPrefix: "tencent/" }],
  ["meta", { provider: "meta", keyPrefix: "meta/" }],
  ["typesafe", { provider: "typesafe", keyPrefix: "typesafe/" }],
]);

// 아래 규칙으로 잇지 못하는 이름. 날짜 꼬리를 뗀 OpenRouter 이름에 LiteLLM 키를 직접 적는다.
// 새 모델의 가격 칸이 비어 있으면 LiteLLM 키를 찾아 여기에 한 줄 더한다. 이 키도 회사 제공사가 맞을 때만 가격이 붙는다.
const ALIASES = new Map<string, string>([
  ["meta/muse-ember", "meta/muse-ember-1.0"],
  ["minimax/minimax-m3", "minimax/MiniMax-M3"],
  ["minimax/minimax-m3.1-flash", "minimax/MiniMax-M3.1-Flash"],
  ["mistralai/mistral-nemo", "mistral/open-mistral-nemo"],
]);

// 가격을 찾을 LiteLLM 키 후보(앞의 것이 먼저)와, 회사 공식 가격이려면 맞아야 하는 제공사.
export type PriceCandidates = { provider: string; keys: string[] };

// 순위표 모델 이름으로 가격 키 후보를 만든다. 회사를 모르면 null 이다.
export function priceCandidates(modelId: string): PriceCandidates | null {
  const slash = modelId.indexOf("/");
  const maker = slash < 0 ? undefined : MAKERS.get(modelId.slice(0, slash));
  if (maker === undefined) return null;

  const name = modelId.slice(slash + 1);
  const names = [name, name.replaceAll(".", "-")];
  // Claude 는 OpenRouter 가 버전을 앞에(claude-4.8-opus), LiteLLM 이 뒤에(claude-opus-4-8) 둔다.
  const claude = /^claude-(\d+(?:\.\d+)?)-([a-z]+)$/.exec(name);
  if (claude) names.push(`claude-${claude[2]}-${claude[1].replace(".", "-")}`);
  // 버전 끝의 .0 을 OpenRouter 는 떼고(jev-1.13) LiteLLM 은 붙인다(jev-1.13.0).
  if (/-\d+\.\d+$/.test(name)) names.push(`${name}.0`);

  const keys = names.map((n) => maker.keyPrefix + n);
  const alias = ALIASES.get(modelId);
  if (alias !== undefined) keys.unshift(alias);
  return { provider: maker.provider, keys: [...new Set(keys)] };
}

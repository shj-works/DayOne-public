// 가격표에 보여 주는 AI 모델과 그 순서. 키는 LiteLLM 가격표의 키이자 DB tb_ai_models.model_key 다.
// 회사마다 묶는다. 회사 이름은 고유명사라 번역하지 않는다.
// DB 에는 LiteLLM 의 모든 모델이 쌓이므로, 화면에 보일 모델을 더하거나 뺄 때는 이 목록만 고친다.
type AiProvider = { id: string; name: string; modelKeys: readonly string[] };

export const AI_PROVIDERS: readonly AiProvider[] = [
  {
    id: "openai",
    name: "OpenAI",
    modelKeys: ["gpt-6.2-astra", "gpt-6.2-sol", "gpt-6.1-terra", "gpt-6-luna"],
  },
  {
    id: "anthropic",
    name: "Anthropic",
    modelKeys: ["claude-fable-5-2", "claude-opus-5-5", "claude-sonnet-5-5", "claude-haiku-5-5"],
  },
  {
    id: "google",
    name: "Google",
    modelKeys: [
      "gemini/gemini-4-argon",
      "gemini/gemini-4-carbon",
      "gemini/gemini-4-neon",
      "gemini/gemini-4-hydrogen",
      "gemini/gemini-3.8-flash",
      "gemini/gemini-3.5-flash-lite",
    ],
  },
  {
    id: "xai",
    name: "xAI",
    modelKeys: ["xai/grok-4.7", "xai/grok-4.20"],
  },
  {
    id: "deepseek",
    name: "DeepSeek",
    modelKeys: ["deepseek/deepseek-v4-pro", "deepseek/deepseek-v4-flash", "deepseek/deepseek-v3.2"],
  },
  {
    id: "mistral",
    name: "Mistral",
    modelKeys: [
      "mistral/mistral-large-4",
      "mistral/mistral-medium-3.5",
      "mistral/mistral-small-2603",
      "mistral/ministral-3-14b-2512",
    ],
  },
];

// DB 에서 가격을 읽을 모델 키 전부.
export const AI_MODEL_KEYS = AI_PROVIDERS.flatMap((provider) => provider.modelKeys);

// 화면에 보이는 모델 이름. 키 앞의 회사 표시(gemini/, xai/ 등)를 떼어 API 에 넣는 모델 이름만 남긴다.
export function modelLabel(modelKey: string): string {
  return modelKey.slice(modelKey.lastIndexOf("/") + 1);
}

// AI 모델 가격 화면 주소. 언어(/ko)는 i18n/navigation 의 Link 가 붙인다.
export const AI_PRICES_HREF = "/ai";

// AI 비용 계산기 화면 주소.
export const AI_CALCULATOR_HREF = "/ai/calculator";

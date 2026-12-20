// AI 구독 요금제(개인용 유료 요금제)의 한 달 요금. 계산기에서 API 비용 아래에 견줘 보인다.
// 요금은 각 회사 공식 페이지에서 직접 확인한 미국 달러 월 결제 가격이며, 가격이 바뀌면 이 파일을 고친다.
// 학생 할인과 팀.기업 요금제는 넣지 않는다. DeepSeek 은 공식 페이지에 유료 구독 요금제가 없어 넣지 않았다.

// 아래 가격을 공식 페이지에서 확인한 날(YYYY-MM-DD). 가격을 고치면 같이 고친다.
export const PLANS_CHECKED_ON = "2026-12-03";

// 요금제 하나. usd 는 월 결제 한 달 요금(미국 달러)이고, source 는 그 가격을 확인한 공식 페이지 주소다.
export type Plan = { key: string; label: string; provider: string; usd: number; source: string };

const CHATGPT_PRO_SOURCE = "https://help.openai.com/en/articles/9793128-about-chatgpt-pro-tiers";
const CLAUDE_SOURCE = "https://claude.com/pricing";
const GOOGLE_SOURCE = "https://gemini.google/us/subscriptions/?hl=en";
const GROK_SOURCE = "https://grok.com/pricing";

// 회사 순서는 models.ts 의 AI_PROVIDERS 와 같고, 회사 안에서는 싼 순서다. 화면에서는 요금이 같으면 이 순서를 지킨다.
// ChatGPT 요금제 페이지는 가격을 스크립트로 채워 읽을 수 없으므로, 같은 가격이 적힌 공식 도움말과 발표 글을 출처로 둔다.
export const PLANS: readonly Plan[] = [
  {
    key: "chatgpt-go",
    label: "ChatGPT Go",
    provider: "OpenAI",
    usd: 8,
    source: "https://openai.com/index/introducing-chatgpt-go/",
  },
  {
    key: "chatgpt-plus",
    label: "ChatGPT Plus",
    provider: "OpenAI",
    usd: 20,
    source: "https://help.openai.com/en/articles/6950777-what-is-chatgpt-plus",
  },
  {
    key: "chatgpt-pro-100",
    label: "ChatGPT Pro 100",
    provider: "OpenAI",
    usd: 100,
    source: CHATGPT_PRO_SOURCE,
  },
  {
    key: "chatgpt-pro-200",
    label: "ChatGPT Pro 200",
    provider: "OpenAI",
    usd: 200,
    source: CHATGPT_PRO_SOURCE,
  },
  {
    key: "chatgpt-pro-500",
    label: "ChatGPT Pro 500",
    provider: "OpenAI",
    usd: 500,
    source: CHATGPT_PRO_SOURCE,
  },
  {
    key: "claude-pro",
    label: "Claude Pro",
    provider: "Anthropic",
    usd: 20,
    source: CLAUDE_SOURCE,
  },
  {
    key: "claude-max",
    label: "Claude Max",
    provider: "Anthropic",
    usd: 100,
    source: CLAUDE_SOURCE,
  },
  {
    key: "claude-ultra",
    label: "Claude Ultra",
    provider: "Anthropic",
    usd: 200,
    source: CLAUDE_SOURCE,
  },
  {
    key: "google-ai-plus",
    label: "Google AI Plus",
    provider: "Google",
    usd: 4.99,
    source: GOOGLE_SOURCE,
  },
  {
    key: "google-ai-pro",
    label: "Google AI Pro",
    provider: "Google",
    usd: 19.99,
    source: GOOGLE_SOURCE,
  },
  {
    key: "google-ai-ultra-5x",
    label: "Google AI Ultra (5x)",
    provider: "Google",
    usd: 99.99,
    source: GOOGLE_SOURCE,
  },
  {
    key: "google-ai-ultra-20x",
    label: "Google AI Ultra (20x)",
    provider: "Google",
    usd: 199.99,
    source: GOOGLE_SOURCE,
  },
  {
    key: "grok-plus",
    label: "Grok Plus",
    provider: "xAI",
    usd: 8,
    source: GROK_SOURCE,
  },
  {
    key: "grok-premium",
    label: "Grok Premium",
    provider: "xAI",
    usd: 30,
    source: GROK_SOURCE,
  },
  {
    key: "grok-super",
    label: "Grok Super",
    provider: "xAI",
    usd: 100,
    source: GROK_SOURCE,
  },
  {
    key: "grok-ultra",
    label: "Grok Ultra",
    provider: "xAI",
    usd: 200,
    source: GROK_SOURCE,
  },
  {
    key: "mistral-pro",
    label: "Mistral Pro",
    provider: "Mistral",
    usd: 14.99,
    source: "https://mistral.ai/pricing",
  },
];

// 다음 조각 맞히기 화면의 미리 계산한 예시(src/features/ai-lab/next-token-demo.json)를 만든다.
// next-token-source.ts 에 적은 판의 토크나이저와 모델을 Hugging Face 에서 받아, 예시 문장마다 확률이 가장 높은 조각을
// STEPS 번 이어 붙이며 단계마다 상위 TOP 개 후보와 확률을 적는다.
// 모델 파일(약 500MB)은 처음 한 번 받아 @huggingface/transformers 패키지 폴더의 .cache 에 두고, 다음부터는 거기서 읽는다.
// 예시 문장이나 판 번호를 바꿨을 때만 돌린다: pnpm --filter @dayone/web gen:next-token-demo
import { writeFile } from "node:fs/promises";
import { Tokenizer } from "@huggingface/tokenizers";
import { AutoModelForCausalLM, Tensor } from "@huggingface/transformers";
import {
  NEXT_TOKEN_DTYPE,
  NEXT_TOKEN_MODEL,
  NEXT_TOKEN_REVISION,
  NEXT_TOKEN_TOKENIZER_CONFIG_URL,
  NEXT_TOKEN_TOKENIZER_JSON_URL,
} from "../src/features/ai-lab/next-token-source.ts";

// 이어 붙일 조각 수와 단계마다 적을 후보 수. 화면은 후보 앞 4개로 보기를 만들고, 답을 열면 후보 전부를 막대로 보인다.
const STEPS = 8;
const TOP = 8;

// 언어 코드는 src/i18n/routing.ts 의 locales 와 같고, 예시 이름은 화면(next-token-game.tsx)의 EXAMPLES 와 같다.
// 하나라도 빠지면 화면 쪽 타입 검사에서 걸린다. pattern 은 규칙 잇기, hint 는 힌트 주고 묻기, story 는 이야기 시작이다.
const PROMPTS = {
  ko: {
    pattern: "월요일, 화요일, 수요일,",
    hint: "한국의 수도는 서울이고, 일본의 수도는",
    story: "옛날 옛날 깊은 산속에",
  },
  en: {
    pattern: "Monday, Tuesday, Wednesday,",
    hint: "The capital of Korea is Seoul, and the capital of Japan is",
    story: "Once upon a time,",
  },
  ja: {
    pattern: "一月、二月、三月、",
    hint: "韓国の首都はソウルで、日本の首都は",
    story: "ある日の朝、",
  },
  zh: {
    pattern: "星期一、星期二、星期三、",
    hint: "韩国的首都是首尔，日本的首都是",
    story: "很久很久以前，",
  },
};

async function fetchJson(url: string): Promise<object> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} 응답 ${response.status}`);
  return (await response.json()) as object;
}

const [tokenizerJson, tokenizerConfig] = await Promise.all([
  fetchJson(NEXT_TOKEN_TOKENIZER_JSON_URL),
  fetchJson(NEXT_TOKEN_TOKENIZER_CONFIG_URL),
]);
const tokenizer = new Tokenizer(tokenizerJson, tokenizerConfig);
const addedIds = new Set(tokenizer.get_added_tokens_decoder().keys());
const model = await AutoModelForCausalLM.from_pretrained(NEXT_TOKEN_MODEL, {
  revision: NEXT_TOKEN_REVISION,
  dtype: NEXT_TOKEN_DTYPE,
  device: "cpu",
});

// 조각 번호의 조각 문자열. 어휘에 없는 번호가 상위 후보에 들면 화면에 보일 글자가 없으므로 멈춘다.
function tokenOf(id: number): string {
  const token = tokenizer.id_to_token(id);
  if (token === undefined) throw new Error(`조각 번호 ${id} 가 어휘에 없습니다.`);
  return token;
}

// 지금까지의 조각 번호 뒤에 올 조각마다 확률을 구한다. 모델 출력(logits)의 마지막 자리를 softmax 로 바꾼다.
// q4f16 모델은 logits 를 16비트 실수로 돌려주므로 32비트로 바꿔 읽는다.
// tsconfig 의 target 이 ES2020 보다 낮아 1n 같은 BigInt 글자를 못 쓰므로 BigInt(1) 로 적는다.
async function nextProbabilities(ids: readonly number[]): Promise<Float64Array> {
  const length = ids.length;
  const output = await model({
    input_ids: new Tensor("int64", BigInt64Array.from(ids.map((id) => BigInt(id))), [1, length]),
    attention_mask: new Tensor("int64", new BigInt64Array(length).fill(BigInt(1)), [1, length]),
  });
  const logits = (output.logits as Tensor).to("float32");
  const vocab = logits.dims[2];
  const row = (logits.data as Float32Array).subarray((length - 1) * vocab, length * vocab);
  let max = -Infinity;
  for (const value of row) if (value > max) max = value;
  const weights = Float64Array.from(row, (value) => Math.exp(value - max));
  const sum = weights.reduce((total, value) => total + value, 0);
  return weights.map((value) => value / sum);
}

// 확률은 소수 넷째 자리(0.01%)까지만 적는다. 화면은 0.1% 단위로 보인다.
function round(value: number): number {
  return Math.round(value * 10_000) / 10_000;
}

// 예시 문장 하나를 STEPS 번 이어 쓴다. 매번 확률이 가장 높은 조각을 붙이므로 다시 돌려도 결과가 같다.
// 후보는 확률이 높은 순서이고, 첫 후보가 모델이 고른 조각이다.
async function continueText(text: string) {
  const prompt = tokenizer.encode(text, { add_special_tokens: false });
  const ids = [...prompt.ids];
  const steps = [];
  for (let step = 0; step < STEPS; step++) {
    const probabilities = await nextProbabilities(ids);
    const top = [...probabilities.keys()]
      .sort((a, b) => probabilities[b] - probabilities[a])
      .slice(0, TOP);
    steps.push({
      candidates: top.map((id) => ({
        id,
        token: tokenOf(id),
        added: addedIds.has(id),
        p: round(probabilities[id]),
      })),
      // 상위 후보 밖 조각들의 확률 합. 반올림한 값끼리 빼면 오차가 쌓이므로 반올림 전 값으로 구한다.
      rest: round(1 - top.reduce((total, id) => total + probabilities[id], 0)),
    });
    ids.push(top[0]);
  }
  return {
    prompt: {
      text,
      ids: prompt.ids,
      tokens: prompt.tokens,
      added: prompt.ids.map((id) => addedIds.has(id)),
    },
    steps,
  };
}

// 모델 호출은 하나씩 차례로 한다.
const demo: Record<string, Record<string, Awaited<ReturnType<typeof continueText>>>> = {};
for (const [locale, prompts] of Object.entries(PROMPTS)) {
  demo[locale] = {};
  for (const [key, text] of Object.entries(prompts)) {
    demo[locale][key] = await continueText(text);
  }
  console.log(`${locale} 예시 ${Object.keys(prompts).length}개를 이어 썼습니다.`);
}

const target = new URL("../src/features/ai-lab/next-token-demo.json", import.meta.url);
await writeFile(target, `${JSON.stringify(demo, null, 2)}\n`);
console.log(`next-token-demo.json 에 ${Object.keys(demo).length}개 언어를 적었습니다.`);

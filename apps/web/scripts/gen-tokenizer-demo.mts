// 토큰 쪼개기 화면의 미리 계산한 예시(src/features/ai-lab/tokenizer-demo.json)를 만든다.
// 화면과 같은 판의 토크나이저 파일을 Hugging Face 에서 받아, 언어마다 같은 뜻의 예시 문장을 조각으로 나눈 결과를 적는다.
// 예시 문장이나 판 번호를 바꿨을 때만 돌린다: pnpm --filter @dayone/web gen:tokenizer-demo
import { writeFile } from "node:fs/promises";
import { Tokenizer } from "@huggingface/tokenizers";
import {
  TOKENIZER_CONFIG_URL,
  TOKENIZER_JSON_URL,
} from "../src/features/ai-lab/tokenizer-source.ts";

// 언어 코드는 src/i18n/routing.ts 의 locales 와 같다. 하나라도 빠지면 화면 쪽 타입 검사에서 걸린다.
const SENTENCES = {
  ko: "AI는 글을 작은 조각으로 나누어 읽습니다.",
  en: "AI reads text by splitting it into small pieces.",
  ja: "AIは文章を小さなかけらに分けて読みます。",
  zh: "AI把文字切成小块来阅读。",
};

async function fetchJson(url: string): Promise<object> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} 응답 ${response.status}`);
  return (await response.json()) as object;
}

const [tokenizerJson, tokenizerConfig] = await Promise.all([
  fetchJson(TOKENIZER_JSON_URL),
  fetchJson(TOKENIZER_CONFIG_URL),
]);
const tokenizer = new Tokenizer(tokenizerJson, tokenizerConfig);
const addedIds = new Set(tokenizer.get_added_tokens_decoder().keys());

// 언어마다 문장, 조각 번호, 조각 문자열, 추가 조각 여부를 같은 순서로 적는다. 칸 묶기는 화면이 token-pieces.ts 로 한다.
const demo = Object.fromEntries(
  Object.entries(SENTENCES).map(([locale, text]) => {
    const { ids, tokens } = tokenizer.encode(text, { add_special_tokens: false });
    return [locale, { text, ids, tokens, added: ids.map((id) => addedIds.has(id)) }];
  }),
);

const target = new URL("../src/features/ai-lab/tokenizer-demo.json", import.meta.url);
await writeFile(target, `${JSON.stringify(demo, null, 2)}\n`);
console.log(`tokenizer-demo.json 에 ${Object.keys(demo).length}개 언어를 적었습니다.`);

// 토큰 쪼개기 화면의 "직접 쪼개 보기"가 쓰는 웹 워커. 12.8MB 토크나이저 파일을 받고 푸는 동안 화면이 멈추지 않게 따로 돈다.
// 파일은 Hugging Face 에서 판 번호를 박은 주소로 받고, 브라우저 저장소(Cache Storage)에 넣어 두어 다음에는 다시 받지 않는다.
// 저장소를 쓸 수 없는 브라우저(사생활 보호 창 등)에서는 저장 없이 받기만 한다.
// 다시 시도할 때는 화면이 이 워커를 끝내고 새 워커를 만든다. 그래서 워커 하나는 파일을 한 번만 받는다.
import { Tokenizer } from "@huggingface/tokenizers";
import { type TokenGroup, tokenGroups } from "./token-pieces";
import {
  TOKENIZER_CACHE_NAME,
  TOKENIZER_CONFIG_URL,
  TOKENIZER_JSON_BYTES,
  TOKENIZER_JSON_URL,
} from "./tokenizer-source";

// 화면이 보내는 요청. encode 의 seq 는 화면이 매번 늘리는 번호이고, 답에 그대로 실려 돌아간다.
export type TokenizerRequest = { type: "load" } | { type: "encode"; seq: number; text: string };

// 워커가 보내는 답. 받는 중(progress), 푸는 중(preparing), 준비 끝(ready), 받기 실패(load-error) 순서로 오고,
// encode 요청마다 result 나 encode-error 가 하나씩 온다.
export type TokenizerReply =
  | { type: "progress"; loaded: number; total: number }
  | { type: "preparing" }
  | { type: "ready" }
  | { type: "load-error" }
  | { type: "result"; seq: number; groups: TokenGroup[]; tokenCount: number }
  | { type: "encode-error"; seq: number };

type Loaded = { tokenizer: Tokenizer; addedIds: Set<number> };

// 받기를 시작하면 채워진다. 받기에 실패하면 null 로 끝난다.
let loading: Promise<Loaded | null> | null = null;

self.addEventListener("message", (event: MessageEvent<TokenizerRequest>) => {
  const request = event.data;
  if (request.type === "load") {
    loading ??= load();
    return;
  }
  void encode(request.seq, request.text);
});

function reply(message: TokenizerReply) {
  self.postMessage(message);
}

async function load(): Promise<Loaded | null> {
  try {
    const cache = await openCache();
    const [tokenizerText, configText] = await Promise.all([
      fetchText(cache, TOKENIZER_JSON_URL, (loaded, total) =>
        reply({ type: "progress", loaded, total }),
      ),
      fetchText(cache, TOKENIZER_CONFIG_URL),
    ]);
    reply({ type: "preparing" });
    const tokenizer = new Tokenizer(JSON.parse(tokenizerText), JSON.parse(configText));
    const addedIds = new Set(tokenizer.get_added_tokens_decoder().keys());
    reply({ type: "ready" });
    return { tokenizer, addedIds };
  } catch {
    reply({ type: "load-error" });
    return null;
  }
}

// 받기가 끝나기 전에 온 요청은 받기가 끝날 때까지 기다렸다가 처리한다.
async function encode(seq: number, text: string) {
  const loaded = await loading;
  if (loaded === null) return;
  try {
    const { ids, tokens } = loaded.tokenizer.encode(text, { add_special_tokens: false });
    const groups = tokenGroups(
      tokens,
      ids,
      ids.map((id) => loaded.addedIds.has(id)),
    );
    reply({ type: "result", seq, groups, tokenCount: ids.length });
  } catch {
    reply({ type: "encode-error", seq });
  }
}

// 브라우저 저장소를 연다. 이 기능이 없거나 막혀 있으면 null 을 돌려주고 저장 없이 받는다.
async function openCache(): Promise<Cache | null> {
  try {
    return await caches.open(TOKENIZER_CACHE_NAME);
  } catch {
    return null;
  }
}

// 저장소에 있으면 꺼내 쓰고, 없으면 받아서 넣어 둔다. 넣기에 실패해도(저장 공간 부족 등) 받은 내용은 그대로 쓴다.
// onProgress 를 주면 받은 바이트 수를 알린다. 응답에 길이가 없으면 미리 적어 둔 파일 크기를 전체로 쓴다.
async function fetchText(
  cache: Cache | null,
  url: string,
  onProgress?: (loaded: number, total: number) => void,
): Promise<string> {
  const cached = await cache?.match(url).catch(() => undefined);
  const response = cached ?? (await fetch(url));
  if (!response.ok) throw new Error(`${url} ${response.status}`);

  let text: string;
  if (onProgress === undefined || response.body === null) {
    text = await response.text();
  } else {
    const total = Number(response.headers.get("content-length")) || TOKENIZER_JSON_BYTES;
    const reader = response.body.getReader();
    const chunks: BlobPart[] = [];
    let loaded = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      loaded += value.byteLength;
      onProgress(loaded, Math.max(total, loaded));
    }
    text = await new Blob(chunks).text();
  }

  if (cached === undefined && cache !== null) {
    await cache
      .put(url, new Response(text, { headers: { "content-type": "application/json" } }))
      .catch(() => undefined);
  }
  return text;
}

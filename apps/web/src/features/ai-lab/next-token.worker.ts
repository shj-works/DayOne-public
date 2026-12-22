// 다음 조각 맞히기 화면의 "내 문장으로 해 보기"가 쓰는 웹 워커. 모델 파일(약 490MB)을 받고 계산하는 동안 화면이 멈추지 않게 따로 돈다.
// 모델과 토크나이저는 @huggingface/transformers 가 Hugging Face 에서 판 번호를 박은 주소로 받아 브라우저 저장소(Cache Storage)에
// 넣어 두므로 다음에는 다시 받지 않는다. 계산은 그래픽 장치(WebGPU)로 한다. 이 모델 파일(q4f16)은 WASM(CPU)으로는 돌지 않는다.
// 다시 시도할 때는 화면이 이 워커를 끝내고 새 워커를 만든다. 그래서 워커 하나는 모델을 한 번만 불러온다.
import {
  AutoModelForCausalLM,
  AutoTokenizer,
  type ProgressInfo,
  Tensor,
} from "@huggingface/transformers";
import type { NextTokenCandidate, NextTokenStep } from "./components/next-token-game";
import {
  NEXT_TOKEN_DOWNLOAD_BYTES,
  NEXT_TOKEN_DTYPE,
  NEXT_TOKEN_MODEL,
  NEXT_TOKEN_REVISION,
} from "./next-token-source";

// 후보로 보일 조각 수. 미리 계산한 예시(scripts/gen-next-token-demo.mts 의 TOP)와 같다.
const TOP = 8;

// 화면이 보내는 요청. predict 의 seq 는 화면이 매번 늘리는 번호이고, 답에 그대로 실려 돌아간다.
// text 는 방문자가 넣은 문장이고, appended 는 그 뒤에 후보를 눌러 붙인 조각 번호들이다.
export type NextTokenRequest =
  | { type: "load" }
  | { type: "predict"; seq: number; text: string; appended: number[] };

// 계산한 문장의 조각들. 앞 promptLength 개는 넣은 문장을 쪼갠 조각이고, 나머지는 눌러 붙인 조각이다.
export type NextTokenSequence = {
  ids: number[];
  tokens: string[];
  added: boolean[];
  promptLength: number;
};

// 워커가 보내는 답. 받는 중(progress), 준비 끝(ready), 불러오기 실패(load-error) 순서로 오고,
// predict 요청마다 result 나 predict-error 가 하나씩 온다.
export type NextTokenReply =
  | { type: "progress"; loaded: number; total: number }
  | { type: "ready" }
  | { type: "load-error" }
  | { type: "result"; seq: number; sequence: NextTokenSequence; step: NextTokenStep }
  | { type: "predict-error"; seq: number };

type Loaded = {
  tokenizer: Awaited<ReturnType<typeof AutoTokenizer.from_pretrained>>["_tokenizer"];
  model: Awaited<ReturnType<typeof AutoModelForCausalLM.from_pretrained>>;
  addedIds: Set<number>;
};

// 불러오기를 시작하면 채워진다. 불러오기에 실패하면 null 로 끝난다.
let loading: Promise<Loaded | null> | null = null;

// 계산은 하나씩 차례로 한다. 화면이 같은 요청을 다시 보내도 모델을 동시에 두 번 돌리지 않는다.
// predict 는 오류를 안에서 모두 잡으므로 이 줄이 끊기지 않는다.
let queue: Promise<void> = Promise.resolve();

// 파일마다 받은 바이트 수. 같은 파일을 두 번 세지 않도록 파일 이름으로 묶는다.
const files = new Map<string, { loaded: number; total: number }>();
let lastPermille = -1;

self.addEventListener("message", (event: MessageEvent<NextTokenRequest>) => {
  const request = event.data;
  if (request.type === "load") {
    loading ??= load();
    return;
  }
  queue = queue.then(() => predict(request.seq, request.text, request.appended));
});

function reply(message: NextTokenReply) {
  self.postMessage(message);
}

async function load(): Promise<Loaded | null> {
  try {
    const options = { revision: NEXT_TOKEN_REVISION, progress_callback: onProgress };
    const [tokenizer, model] = await Promise.all([
      AutoTokenizer.from_pretrained(NEXT_TOKEN_MODEL, options),
      AutoModelForCausalLM.from_pretrained(NEXT_TOKEN_MODEL, {
        ...options,
        dtype: NEXT_TOKEN_DTYPE,
        device: "webgpu",
      }),
    ]);
    const addedIds = new Set(tokenizer._tokenizer.get_added_tokens_decoder().keys());
    reply({ type: "ready" });
    return { tokenizer: tokenizer._tokenizer, model, addedIds };
  } catch {
    reply({ type: "load-error" });
    return null;
  }
}

// 파일마다 받은 양을 모두 더해 알린다. 전체 길이는 미리 적어 둔 크기와 파일들이 알려 준 크기 중 큰 쪽이다.
// 받는 중 알림은 아주 잦으므로 막대가 0.1% 이상 움직일 때만 보낸다. 브라우저 저장소에서 읽을 때도 같은 알림이 온다.
function onProgress(info: ProgressInfo) {
  if (info.status !== "progress") return;
  files.set(info.file, { loaded: info.loaded, total: info.total });
  let loaded = 0;
  let total = 0;
  for (const file of files.values()) {
    loaded += file.loaded;
    total += file.total;
  }
  total = Math.max(total, NEXT_TOKEN_DOWNLOAD_BYTES);
  const permille = Math.floor((loaded / total) * 1000);
  if (permille === lastPermille) return;
  lastPermille = permille;
  reply({ type: "progress", loaded, total });
}

// 넣은 문장 뒤에 눌러 붙인 조각을 이어 놓고, 그다음에 올 조각의 후보와 확률을 구한다.
// 모델에는 마지막 자리의 결과(logits)만 내게 한다(num_logits_to_keep).
// 그래픽 장치 메모리에 남는 출력(present 로 시작하는 캐시)은 다 쓴 뒤 직접 비운다. 비우지 않으면 계산할 때마다 메모리가 쌓인다.
// 받기가 끝나기 전에 온 요청은 받기가 끝날 때까지 기다렸다가 처리한다.
// tsconfig 의 target 이 ES2020 보다 낮아 1n 같은 BigInt 글자를 못 쓰므로 BigInt(1) 로 적는다.
async function predict(seq: number, text: string, appended: number[]) {
  const loaded = await loading;
  if (loaded === null) return;
  try {
    const prompt = loaded.tokenizer.encode(text, { add_special_tokens: false });
    const ids = [...prompt.ids, ...appended];
    const length = ids.length;
    const outputs = (await loaded.model({
      input_ids: new Tensor("int64", BigInt64Array.from(ids.map((id) => BigInt(id))), [1, length]),
      attention_mask: new Tensor("int64", new BigInt64Array(length).fill(BigInt(1)), [1, length]),
      num_logits_to_keep: new Tensor("int64", BigInt64Array.from([BigInt(1)]), []),
    })) as Record<string, Tensor>;
    let step: NextTokenStep;
    try {
      step = nextStep(loaded, outputs.logits);
    } finally {
      for (const tensor of Object.values(outputs)) {
        if (tensor.location === "gpu-buffer") tensor.dispose();
      }
    }
    reply({
      type: "result",
      seq,
      sequence: {
        ids,
        tokens: [
          ...prompt.tokens,
          ...appended.map((id) => loaded.tokenizer.id_to_token(id) ?? ""),
        ],
        added: ids.map((id) => loaded.addedIds.has(id)),
        promptLength: prompt.ids.length,
      },
      step,
    });
  } catch {
    reply({ type: "predict-error", seq });
  }
}

// 마지막 자리의 logits 를 softmax 로 확률로 바꿔 앞 TOP 개 후보를 만든다. q4f16 모델은 logits 를 16비트로 내므로 32비트로 바꿔 읽는다.
// 어휘에 글자가 없는 번호(모델 출력 칸이 어휘보다 많아 생긴 빈 칸)는 후보에서 빼고, 그 확률은 그 밖의 조각(rest)에 들어간다.
function nextStep(loaded: Loaded, logits: Tensor): NextTokenStep {
  const values = logits.to("float32");
  const [, rows, vocab] = values.dims;
  const row = (values.data as Float32Array).subarray((rows - 1) * vocab, rows * vocab);
  let max = -Infinity;
  for (const value of row) if (value > max) max = value;
  let sum = 0;
  for (const value of row) sum += Math.exp(value - max);

  const candidates: NextTokenCandidate[] = [];
  for (const id of topIndices(row, TOP)) {
    const token = loaded.tokenizer.id_to_token(id);
    if (token === undefined) continue;
    candidates.push({
      id,
      token,
      added: loaded.addedIds.has(id),
      p: Math.exp(row[id] - max) / sum,
    });
  }
  // 실수 계산 오차로 1 보다 조금 넘게 더해지면 음수가 되므로 0 에서 자른다.
  const shown = candidates.reduce((total, candidate) => total + candidate.p, 0);
  return { candidates, rest: Math.max(0, 1 - shown) };
}

// 값이 큰 순서로 앞 count 개의 자리. 어휘 전체(약 25만 개)를 정렬하지 않고 한 번 훑으며 작은 목록에 끼워 넣는다.
// 값이 같으면 앞 번호가 먼저 온다.
function topIndices(values: Float32Array, count: number): number[] {
  const top: number[] = [];
  for (let index = 0; index < values.length; index++) {
    const value = values[index];
    if (top.length === count) {
      if (value <= values[top[count - 1]]) continue;
      top.pop();
    }
    let at = top.length;
    while (at > 0 && values[top[at - 1]] < value) at--;
    top.splice(at, 0, index);
  }
  return top;
}

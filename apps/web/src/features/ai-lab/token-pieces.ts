// 토크나이저가 돌려준 조각을 화면에 보일 칸으로 묶는다. 서버(미리 계산한 예시), 워커(직접 쪼개 보기), 다음 조각 맞히기 화면이 함께 쓴다.
// 노드 스크립트에서도 바로 불러올 수 있게 @/ 별칭 import 를 두지 않는다.

// 칸의 종류. normal 은 온전한 글자만 든 조각 하나, split 은 글자 하나가 여러 조각으로 갈린 묶음,
// special 은 <|im_end|> 처럼 모델에 신호를 주는 추가 조각(added token) 하나다.
export type TokenKind = "normal" | "split" | "special";

// 화면의 칸 하나. text 는 조각의 바이트를 다시 글자로 푼 값이고, ids 는 그 칸에 든 조각 번호들이다.
export type TokenGroup = { text: string; ids: number[]; kind: TokenKind };

// Qwen 토크나이저(바이트 단위 BPE)는 바이트 하나를 보이는 글자 하나로 바꿔 조각 문자열에 담는다(GPT-2 와 같은 표).
// 그 표를 거꾸로 만들어 조각 문자열에서 원래 바이트를 되찾는다.
const BYTE_OF_CHAR = buildByteTable();

function buildByteTable(): Map<number, number> {
  const bytes: number[] = [];
  for (let b = 33; b <= 126; b++) bytes.push(b);
  for (let b = 161; b <= 172; b++) bytes.push(b);
  for (let b = 174; b <= 255; b++) bytes.push(b);
  const chars = [...bytes];
  let extra = 0;
  for (let b = 0; b < 256; b++) {
    if (!bytes.includes(b)) {
      bytes.push(b);
      chars.push(256 + extra);
      extra++;
    }
  }
  return new Map(chars.map((char, index) => [char, bytes[index]]));
}

const encoder = new TextEncoder();
const decoder = new TextDecoder();
// 글자 일부만 든 조각을 가려낼 때 쓴다. 바이트가 온전한 UTF-8 글자가 아니면 대체 문자로 바꾸지 않고 오류를 낸다.
const strictDecoder = new TextDecoder("utf-8", { fatal: true });
const graphemes = new Intl.Segmenter(undefined, { granularity: "grapheme" });

// 사람이 보는 글자 수. 여러 코드 포인트를 합쳐 그리는 글자도 한 글자로 센다.
export function countCharacters(text: string): number {
  return Array.from(graphemes.segment(text)).length;
}

// 조각 문자열 목록을 칸 목록으로 바꾼다. tokens, ids, added 는 같은 순서이고 added 는 추가 조각인지 여부다.
// 조각 바이트를 이어 붙여 UTF-8 글자 단위로 다시 끊고, 글자마다 첫 바이트와 끝 바이트가 든 조각을 적는다.
// 글자가 앞 칸의 마지막 조각에서 시작하면 그 칸에 붙이고, 아니면 새 칸을 연다.
// 그래서 온전한 글자만 든 조각은 칸 하나가 되고, 글자 하나가 여러 조각에 걸치면 그 조각들이 한 칸으로 묶인다.
export function tokenGroups(
  tokens: readonly string[],
  ids: readonly number[],
  added: readonly boolean[],
): TokenGroup[] {
  const bytes: number[] = [];
  const owners: number[] = [];
  tokens.forEach((token, index) => {
    for (const byte of tokenBytes(token, added[index])) {
      bytes.push(byte);
      owners.push(index);
    }
  });

  const spans: { text: string; first: number; last: number }[] = [];
  let start = 0;
  while (start < bytes.length) {
    const length = charLength(bytes, start);
    const text = decoder.decode(Uint8Array.from(bytes.slice(start, start + length)));
    const first = owners[start];
    const last = owners[start + length - 1];
    const current = spans.at(-1);
    if (current !== undefined && first <= current.last) {
      current.text += text;
      current.last = Math.max(current.last, last);
    } else {
      spans.push({ text, first, last });
    }
    start += length;
  }

  return spans.map(({ text, first, last }) => ({
    text,
    ids: ids.slice(first, last + 1),
    kind: last > first ? "split" : added[first] ? "special" : "normal",
  }));
}

// 조각 하나를 화면에 보일 글자로 푼다. 다음 조각 맞히기의 후보처럼 조각을 하나씩 따로 보일 때 쓴다.
// 한 글자가 여러 조각으로 나뉘어 이 조각에 그 일부만 들었으면 partial 이 true 이고, 모자란 부분은 대체 문자(U+FFFD)로 보인다.
export function tokenText(token: string, added: boolean): { text: string; partial: boolean } {
  const bytes = Uint8Array.from(tokenBytes(token, added));
  try {
    return { text: strictDecoder.decode(bytes), partial: false };
  } catch {
    return { text: decoder.decode(bytes), partial: true };
  }
}

// 조각 하나의 바이트. 추가 조각은 표를 거치지 않은 글자 그대로라 UTF-8 로 바꾼다.
function tokenBytes(token: string, added: boolean): number[] {
  if (added) return Array.from(encoder.encode(token));
  const result: number[] = [];
  for (const char of token) {
    const byte = BYTE_OF_CHAR.get(char.codePointAt(0) ?? -1);
    // 표에 없는 글자는 나오지 않아야 하지만, 나오면 그 글자를 UTF-8 로 그대로 쓴다.
    if (byte === undefined) result.push(...encoder.encode(char));
    else result.push(byte);
  }
  return result;
}

// start 자리에서 시작하는 UTF-8 글자 하나의 바이트 수.
// 뒤따르는 바이트가 모자라거나 이어지는 바이트가 아니면 거기까지만 끊고, 그 부분은 대체 문자(U+FFFD)로 보인다.
function charLength(bytes: readonly number[], start: number): number {
  const expected = leadLength(bytes[start]);
  for (let offset = 1; offset < expected; offset++) {
    const next = bytes[start + offset];
    if (next === undefined || (next & 0xc0) !== 0x80) return offset;
  }
  return expected;
}

// UTF-8 첫 바이트가 알려 주는 글자 길이. 첫 바이트가 될 수 없는 값은 1 로 두어 대체 문자 하나가 된다.
function leadLength(lead: number): number {
  if (lead < 0x80) return 1;
  if (lead >= 0xc2 && lead < 0xe0) return 2;
  if (lead >= 0xe0 && lead < 0xf0) return 3;
  if (lead >= 0xf0 && lead < 0xf5) return 4;
  return 1;
}

import { VILLAGE_RESIDENTS } from "./village";

// gzip 파일의 첫 두 바이트.
const GZIP_MAGIC = [0x1f, 0x8b];

// 주민 VRM 파일을 모두 받아 VILLAGE_RESIDENTS 순서대로 돌려준다. 받는 동안 지금까지 받은 바이트 합을 onProgress 로 알린다.
// 파일은 gzip 으로 묶어 두었다. 받은 내용이 gzip 이면 이 브라우저에서 풀고, 서버가 이미 풀어서 보냈으면 그대로 쓴다.
// signal 이 끊기면 받기를 멈추고 AbortError 를 던진다.
export async function downloadResidents(
  signal: AbortSignal,
  onProgress: (loaded: number) => void,
): Promise<ArrayBuffer[]> {
  const loaded = VILLAGE_RESIDENTS.map(() => 0);
  return Promise.all(
    VILLAGE_RESIDENTS.map(async ({ file }, index) => {
      const response = await fetch(file, { signal });
      if (!response.ok || response.body === null) {
        throw new Error(`${file}: HTTP ${response.status}`);
      }
      const chunks: Uint8Array<ArrayBuffer>[] = [];
      const reader = response.body.getReader();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        loaded[index] += value.byteLength;
        onProgress(loaded.reduce((sum, bytes) => sum + bytes, 0));
      }
      const blob = new Blob(chunks);
      const head = new Uint8Array(await blob.slice(0, GZIP_MAGIC.length).arrayBuffer());
      if (!GZIP_MAGIC.every((byte, at) => head[at] === byte)) return blob.arrayBuffer();
      const unpacked = blob.stream().pipeThrough(new DecompressionStream("gzip"));
      return new Response(unpacked).arrayBuffer();
    }),
  );
}

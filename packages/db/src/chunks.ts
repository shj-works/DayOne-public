// INSERT 한 번에 넣는 행 수. Postgres 바인드 값 한도(65535개)를 넘지 않게 나눈다.
const CHUNK_SIZE = 1000;

// 행 목록을 CHUNK_SIZE 개씩 나눈다. 빈 배열이면 빈 배열을 돌려준다.
export function toChunks<T>(rows: T[]): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < rows.length; i += CHUNK_SIZE) {
    chunks.push(rows.slice(i, i + CHUNK_SIZE));
  }
  return chunks;
}

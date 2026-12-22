// 토큰 쪼개기 화면이 쓰는 토크나이저 파일. Qwen3.5-0.8B 저장소의 판 번호(커밋)를 주소에 박아 두어 파일이 바뀌지 않게 한다.
// 방문자 브라우저가 Hugging Face 에서 직접 받고(tokenizer.worker.ts), 미리 계산한 예시(scripts/gen-tokenizer-demo.mts)도 같은 주소에서 받는다.
// 노드 스크립트가 이 파일을 확장자째 바로 불러오므로 @/ 별칭 import 를 두지 않는다.
export const TOKENIZER_MODEL = "Qwen/Qwen3.5-0.8B";
export const TOKENIZER_MODEL_URL = `https://huggingface.co/${TOKENIZER_MODEL}`;
const TOKENIZER_REVISION = "2fc06364715b967f1860aea9cf38778875588b17";
const FILE_BASE = `${TOKENIZER_MODEL_URL}/resolve/${TOKENIZER_REVISION}`;

export const TOKENIZER_JSON_URL = `${FILE_BASE}/tokenizer.json`;
export const TOKENIZER_CONFIG_URL = `${FILE_BASE}/tokenizer_config.json`;

// tokenizer.json 크기(바이트). 받기 전 안내에 쓰고, 응답에 길이가 없을 때 진행률의 전체 크기로 쓴다.
export const TOKENIZER_JSON_BYTES = 12_807_982;

// 받은 파일을 넣어 두는 브라우저 저장소(Cache Storage) 이름. 판 번호가 들어 있어 판을 바꾸면 새로 받는다.
export const TOKENIZER_CACHE_NAME = `ai-lab-tokenizer-${TOKENIZER_REVISION}`;

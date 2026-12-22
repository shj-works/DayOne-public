// 다음 조각 맞히기 화면이 쓰는 모델. Qwen3.5-0.8B 를 ONNX 로 바꾼 저장소의 판 번호(커밋)를 박아 두어 파일이 바뀌지 않게 한다.
// 미리 계산한 예시(scripts/gen-next-token-demo.mts)가 이 판의 토크나이저와 모델 파일로 만든다.
// 노드 스크립트가 이 파일을 확장자째 바로 불러오므로 @/ 별칭 import 를 두지 않는다.
export const NEXT_TOKEN_MODEL = "onnx-community/Qwen3.5-0.8B-Text-ONNX";
export const NEXT_TOKEN_MODEL_URL = `https://huggingface.co/${NEXT_TOKEN_MODEL}`;
export const NEXT_TOKEN_REVISION = "25cdf33f386b487a25f3d743e86442517bdb77ff";

// 받을 모델 파일 종류. 가중치는 4비트, 계산은 16비트인 파일(onnx/model_q4f16.onnx)이다.
export const NEXT_TOKEN_DTYPE = "q4f16";

// 이 저장소의 토크나이저 파일은 토큰 쪼개기 화면이 쓰는 Qwen/Qwen3.5-0.8B 의 것과 달라서 따로 받는다.
const FILE_BASE = `${NEXT_TOKEN_MODEL_URL}/resolve/${NEXT_TOKEN_REVISION}`;
export const NEXT_TOKEN_TOKENIZER_JSON_URL = `${FILE_BASE}/tokenizer.json`;
export const NEXT_TOKEN_TOKENIZER_CONFIG_URL = `${FILE_BASE}/tokenizer_config.json`;

// 내 문장으로 해 보기에서 방문자 브라우저가 Hugging Face 에서 받는 파일 6개의 크기 합(바이트, 위 판 기준). 받는 중 막대의 전체 길이로 쓴다.
// onnx/model_q4f16.onnx_data 469,331,968 + tokenizer.json 19,226,111 + onnx/model_q4f16.onnx 597,442
// + tokenizer_config.json 10,027 + config.json 1,989 + generation_config.json 120
export const NEXT_TOKEN_DOWNLOAD_BYTES = 489_167_657;

// 모델을 돌리는 실행 파일(ONNX Runtime) 크기(바이트). @huggingface/transformers 가 jsDelivr 에서 받아 브라우저에 저장한다.
// ort-wasm-simd-threaded.asyncify.wasm 26,861,777 + ort-wasm-simd-threaded.asyncify.mjs 53,057
export const NEXT_TOKEN_RUNTIME_BYTES = 26_914_834;

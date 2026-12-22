// AI 마을 화면 주소. 언어(/ko)는 i18n/navigation 의 Link 가 붙인다.
export const VILLAGE_HREF = "/lab/village";

// 마을 하늘색. 3D 화면 배경과, 3D 화면을 그리기 전 같은 자리의 배경에 함께 쓴다.
export const VILLAGE_SKY = "#bfe3f5";

// 마을 주민. AI 모델 하나가 주민 한 명이고, 배열 순서대로 3D 화면 왼쪽부터 선다.
// 이름과 회사 이름은 messages 네 언어의 Village.residents 에 있다. ko.json 에 빠지면 타입 검사에서 걸린다.
// color 는 머리 색으로, 모델이나 모델을 만든 회사의 대표 색이다(큐니는 Qwen 로고 색).
// file 은 apps/web/public/village 의 파일이다. VRoid Studio 에서 내보낸 VRM 을 저장소 밖 도구로 줄이고
// (텍스처 512 픽셀, 표정 데이터는 값이 그대로인 sparse 형식) gzip 으로 묶었다. 브라우저가 받은 뒤 푼다(village-download.ts).
// bytes 는 그 gzip 파일 크기(바이트)이고, 파일을 바꾸면 함께 고친다.
export const VILLAGE_RESIDENTS = [
  {
    id: "kana",
    model: "kanana-1.5-2.1b",
    color: "#FEE500",
    file: "/village/kana.vrm.gz",
    bytes: 1_588_145,
  },
  {
    id: "midi",
    model: "Midm-2.0-Mini",
    color: "#FE2E36",
    file: "/village/midi.vrm.gz",
    bytes: 2_018_843,
  },
  {
    id: "quni",
    model: "Qwen3.5-4B",
    color: "#082DFF",
    file: "/village/quni.vrm.gz",
    bytes: 1_475_460,
  },
] as const;

// 마을을 보려고 받는 파일 크기 합(바이트). 받기 막대와 받는 중 안내에 쓴다.
export const VILLAGE_DOWNLOAD_BYTES = VILLAGE_RESIDENTS.reduce((sum, { bytes }) => sum + bytes, 0);

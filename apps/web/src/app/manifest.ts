import type { MetadataRoute } from "next";

// 휴대폰 홈 화면에 앱처럼 설치할 때 브라우저가 읽는 정보. /manifest.webmanifest 로 나간다.
// 시작 주소 / 는 proxy 가 언어가 붙은 주소(/ko 등)로 보낸다.
// 화면이 밝은 테마 하나뿐이므로 상단 막대와 시작 화면 색은 흰색으로 맞춘다.
// 아이콘은 임시 그림이다. 디자이너 아이콘이 오면 public/icons 의 파일만 같은 이름으로 바꾼다.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "DayOne",
    short_name: "DayOne",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}

import { defineRouting } from "next-intl/routing";

// 지원 언어와 주소 규칙. 언어를 더하거나 뺄 때는 이 파일과 messages 폴더만 고친다.
export const routing = defineRouting({
  locales: ["ko", "en", "ja", "zh"],
  defaultLocale: "ko",
  // 기본 언어인 ko 도 /ko 처럼 주소에 언어를 붙인다.
  localePrefix: "always",
});

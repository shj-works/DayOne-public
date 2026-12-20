import createMiddleware from "next-intl/middleware";
import { routing } from "@/i18n/routing";

// 언어가 없는 주소(예: /)를 언어가 붙은 주소로 보낸다.
// 언어는 쿠키, 브라우저 언어 설정, 기본값(ko) 순서로 고른다.
export default createMiddleware(routing);

export const config = {
  // api, Next 내부 경로(_next, _vercel), 점이 들어간 파일 경로(favicon.ico 등)는 건너뛴다.
  matcher: "/((?!api|_next|_vercel|.*\\..*).*)",
};

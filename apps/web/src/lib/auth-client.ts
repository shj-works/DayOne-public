import { createAuthClient } from "better-auth/react";

// 브라우저에서 쓰는 로그인 도구. 로그인 상태 조회(useSession), 구글 로그인, 로그아웃 요청을 /api/auth 로 보낸다.
// 주소를 주지 않으면 브라우저에 열린 사이트 주소 + /api/auth 로 보내므로 로컬과 운영에서 그대로 동작한다.
export const authClient = createAuthClient();

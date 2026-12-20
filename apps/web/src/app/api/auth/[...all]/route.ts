import { getAuth } from "@/lib/auth";

// 로그인 API. /api/auth 아래 주소(get-session, sign-in/social, callback/google, sign-out 등)를 모두 Better Auth 에 넘긴다.
// Better Auth 기본 주소는 GET 과 POST 만 쓴다. 로그인 객체는 요청이 올 때 getAuth() 로 꺼낸다(lib/auth.ts 참고).
function handleAuth(request: Request) {
  return getAuth().handler(request);
}

export { handleAuth as GET, handleAuth as POST };

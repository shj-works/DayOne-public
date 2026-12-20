import "server-only";
import { tbAccounts, tbSessions, tbUsers, tbVerifications } from "@dayone/db/schema";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { betterAuth } from "better-auth/minimal";
import { getDb } from "@/lib/db";

// 로그인(Better Auth) 설정. 구글 로그인만 쓰고, 세션은 DB(tb_sessions)에 둔다.
// /api/auth 주소(app/api/auth/[...all]/route.ts)가 요청마다 getAuth() 로 이 객체를 꺼내 쓴다.
// betterAuth() 는 만들자마자 비밀값 검사와 초기화를 시작한다. 빌드할 때나 로그인 값이 없는 Preview 배포에서
// 모듈을 읽기만 해도 오류가 나지 않도록, getDb() 처럼 첫 요청 때 한 번 만들고 다시 쓴다.
// better-auth/minimal 은 Kysely 없이 어댑터(drizzleAdapter)만으로 도는 진입점이다. 표는 drizzle-kit 마이그레이션으로 만든다.
let auth: ReturnType<typeof createAuth> | undefined;

export function getAuth() {
  auth ??= createAuth();
  return auth;
}

function createAuth() {
  return betterAuth({
    // 이 사이트 주소. 구글이 로그인 뒤 돌려보낼 주소(/api/auth/callback/google)와 쿠키의 secure 여부가 여기서 정해진다.
    baseURL: readEnv("BETTER_AUTH_URL"),
    // 쿠키 서명과 토큰 암호화에 쓰는 비밀값.
    secret: readEnv("BETTER_AUTH_SECRET"),
    // Better Auth 의 모델 이름(user 등)과 표를 잇는다. 열은 속성 이름으로 찾는다(packages/db/src/schema/auth.ts 참고).
    database: drizzleAdapter(getDb(), {
      provider: "pg",
      schema: {
        user: tbUsers,
        session: tbSessions,
        account: tbAccounts,
        verification: tbVerifications,
      },
    }),
    // 구글이 준 접근 토큰과 갱신 토큰을 암호화해서 tb_accounts 에 넣는다.
    account: { encryptOAuthTokens: true },
    user: {
      additionalFields: {
        // 승인 상태를 세션의 회원 정보에 싣는다. input 이 false 라 회원이 로그인 API 로 바꾸려 하면 400 이 나고,
        // 처음 로그인할 때는 pending 으로 들어간다. approved 로 바꾸는 것은 운영자가 DB 에서 한다.
        approvalStatus: { type: "string", input: false, defaultValue: "pending" },
      },
    },
    socialProviders: {
      google: {
        clientId: readEnv("GOOGLE_CLIENT_ID"),
        clientSecret: readEnv("GOOGLE_CLIENT_SECRET"),
      },
    },
  });
}

// 로그인 환경 변수를 읽는다. 없으면 어디를 고칠지 알려 주고 멈춘다(apps/web/.env.example 참고).
function readEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} 이 없습니다. apps/web/.env.local 을 확인하세요.`);
  }
  return value;
}

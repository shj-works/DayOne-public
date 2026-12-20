import { inArray } from "drizzle-orm";
import {
  boolean,
  check,
  foreignKey,
  index,
  primaryKey,
  snakeCase,
  text,
  timestamp,
  unique,
} from "drizzle-orm/pg-core";
import { auditColumns } from "./audit-columns.ts";

// 로그인 표 4개는 Better Auth(apps/web/src/lib/auth)가 읽고 쓴다.
// Better Auth 는 열을 속성 이름으로 찾으므로 속성 이름은 Better Auth 필드 이름(name, emailVerified 등)과 같아야 한다.
// Better Auth 가 쓰는 필드는 지금 쓰지 않아도 열이 있어야 한다. 없으면 시작할 때 스키마 불일치 오류를 낸다.
// Better Auth 가 모르는 열(감사 열, 승인 상태)은 기본값이 있어야 한다. 없으면 Better Auth 의 INSERT 가 실패한다.
// id 는 Better Auth 가 만드는 임의 문자열이다.

// 회원 승인 상태. 처음 로그인하면 pending 이고, 운영자가 DB 에서 approved 로 바꾸면 회원 기능(계산 저장)을 쓴다.
// blocked 는 회원 기능을 막는다. 로그인 자체와 회원이 아니어도 되는 화면은 상태와 상관없이 쓴다.
export const USER_APPROVAL_STATUSES = ["pending", "approved", "blocked"] as const;

// 회원. 구글로 처음 로그인하면 1행이 생긴다.
export const tbUsers = snakeCase.table(
  "tb_users",
  {
    id: text(),
    name: text().notNull(),
    email: text().notNull(),
    emailVerified: boolean().default(false).notNull(),
    image: text(),
    approvalStatus: text({ enum: USER_APPROVAL_STATUSES }).default("pending").notNull(),
    ...auditColumns(),
  },
  (t) => [
    primaryKey({ name: "tb_users_pk", columns: [t.id] }),
    unique("tb_users_email_uk").on(t.email),
    check("tb_users_approval_status_ck", inArray(t.approvalStatus, USER_APPROVAL_STATUSES)),
  ],
);

// 로그인 세션. 로그인할 때마다 1행이 생기고, 로그아웃하거나 회원이 지워지면 함께 지워진다.
// 브라우저 쿠키에는 token 이 들어가고, 요청마다 token 으로 이 표를 찾는다.
export const tbSessions = snakeCase.table(
  "tb_sessions",
  {
    id: text(),
    userId: text().notNull(),
    token: text().notNull(),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
    ipAddress: text(),
    userAgent: text(),
    ...auditColumns(),
  },
  (t) => [
    primaryKey({ name: "tb_sessions_pk", columns: [t.id] }),
    unique("tb_sessions_token_uk").on(t.token),
    foreignKey({
      name: "tb_sessions_user_id_fk",
      columns: [t.userId],
      foreignColumns: [tbUsers.id],
    }).onDelete("cascade"),
    index("tb_sessions_user_id_idx").on(t.userId),
  ],
);

// 로그인 수단. 회원 1명이 구글 계정 1개로 로그인하면 1행이고, 나중에 네이버와 카카오를 더하면 수단마다 1행씩 는다.
// 같은 수단의 같은 계정은 1행뿐이다. 로그인할 때 providerId 와 accountId 로 이 표를 찾는다.
// accessToken 과 refreshToken 은 Better Auth 가 암호화해서 넣고, idToken 은 받은 그대로 넣는다.
// 이 서비스는 구글 API 를 부르지 않아 토큰을 읽지 않는다.
// password 는 이메일 비밀번호 로그인용이라 늘 비어 있다. Better Auth 가 열이 있는지 검사하므로 둔다.
export const tbAccounts = snakeCase.table(
  "tb_accounts",
  {
    id: text(),
    userId: text().notNull(),
    providerId: text().notNull(),
    accountId: text().notNull(),
    accessToken: text(),
    refreshToken: text(),
    idToken: text(),
    accessTokenExpiresAt: timestamp({ withTimezone: true }),
    refreshTokenExpiresAt: timestamp({ withTimezone: true }),
    scope: text(),
    password: text(),
    ...auditColumns(),
  },
  (t) => [
    primaryKey({ name: "tb_accounts_pk", columns: [t.id] }),
    unique("tb_accounts_provider_id_account_id_uk").on(t.providerId, t.accountId),
    foreignKey({
      name: "tb_accounts_user_id_fk",
      columns: [t.userId],
      foreignColumns: [tbUsers.id],
    }).onDelete("cascade"),
    index("tb_accounts_user_id_idx").on(t.userId),
  ],
);

// 잠깐 쓰고 버리는 확인 값. 구글 로그인 중에는 되돌아온 요청이 이 사이트가 보낸 것인지 확인하는 값(OAuth state)이 들어간다.
// 로그인이 끝나거나 expiresAt 이 지나면 쓸모가 없다.
export const tbVerifications = snakeCase.table(
  "tb_verifications",
  {
    id: text(),
    identifier: text().notNull(),
    value: text().notNull(),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
    ...auditColumns(),
  },
  (t) => [
    primaryKey({ name: "tb_verifications_pk", columns: [t.id] }),
    index("tb_verifications_identifier_idx").on(t.identifier),
  ],
);

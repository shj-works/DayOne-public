-- Custom SQL migration file, put your code below! --
-- 로그인 표 4개(tb_users, tb_sessions, tb_accounts, tb_verifications)에 코멘트와 권한을 붙인다. 네 표 모두 웹의 Better Auth 가 읽고 쓴다.
-- tb_users
COMMENT ON TABLE tb_users IS '회원. 구글로 처음 로그인하면 1행 생김';
--> statement-breakpoint
COMMENT ON COLUMN tb_users.id IS '회원 ID (Better Auth 가 만드는 임의 문자열)';
--> statement-breakpoint
COMMENT ON COLUMN tb_users.name IS '이름 (구글 프로필 이름)';
--> statement-breakpoint
COMMENT ON COLUMN tb_users.email IS '이메일 (구글 계정 이메일)';
--> statement-breakpoint
COMMENT ON COLUMN tb_users.email_verified IS '이메일 확인 여부 (구글이 준 값)';
--> statement-breakpoint
COMMENT ON COLUMN tb_users.image IS '프로필 사진 주소 (구글 프로필 사진)';
--> statement-breakpoint
COMMENT ON COLUMN tb_users.approval_status IS '승인 상태 (pending 대기, approved 승인, blocked 차단). 운영자가 DB 에서 바꾸며 approved 만 회원 기능(계산 저장)을 씀';
--> statement-breakpoint
COMMENT ON COLUMN tb_users.created_at IS '생성 시각 (UTC)';
--> statement-breakpoint
COMMENT ON COLUMN tb_users.created_by IS '생성 주체 (DB 역할 이름)';
--> statement-breakpoint
COMMENT ON COLUMN tb_users.updated_at IS '마지막 수정 시각 (UTC). 수정 전에는 생성 시각과 같음';
--> statement-breakpoint
COMMENT ON COLUMN tb_users.updated_by IS '마지막 수정 주체 (DB 역할 이름)';
--> statement-breakpoint
-- tb_sessions
COMMENT ON TABLE tb_sessions IS '로그인 세션. 로그인할 때마다 1행 생기고, 로그아웃하거나 회원이 지워지면 함께 지워짐';
--> statement-breakpoint
COMMENT ON COLUMN tb_sessions.id IS '세션 ID (Better Auth 가 만드는 임의 문자열)';
--> statement-breakpoint
COMMENT ON COLUMN tb_sessions.user_id IS '회원 ID (tb_users.id)';
--> statement-breakpoint
COMMENT ON COLUMN tb_sessions.token IS '세션 토큰. 브라우저 쿠키에 들어가며 요청마다 이 값으로 세션을 찾음';
--> statement-breakpoint
COMMENT ON COLUMN tb_sessions.expires_at IS '만료 시각 (UTC). 지나면 다시 로그인해야 함';
--> statement-breakpoint
COMMENT ON COLUMN tb_sessions.ip_address IS '로그인한 곳의 IP 주소';
--> statement-breakpoint
COMMENT ON COLUMN tb_sessions.user_agent IS '로그인한 브라우저 정보 (User-Agent 헤더 그대로)';
--> statement-breakpoint
COMMENT ON COLUMN tb_sessions.created_at IS '생성 시각 (UTC)';
--> statement-breakpoint
COMMENT ON COLUMN tb_sessions.created_by IS '생성 주체 (DB 역할 이름)';
--> statement-breakpoint
COMMENT ON COLUMN tb_sessions.updated_at IS '마지막 수정 시각 (UTC). 수정 전에는 생성 시각과 같음';
--> statement-breakpoint
COMMENT ON COLUMN tb_sessions.updated_by IS '마지막 수정 주체 (DB 역할 이름)';
--> statement-breakpoint
-- tb_accounts
COMMENT ON TABLE tb_accounts IS '로그인 수단. 회원의 로그인 수단(구글 등)마다 1행이고, 같은 수단의 같은 계정은 1행뿐';
--> statement-breakpoint
COMMENT ON COLUMN tb_accounts.id IS '로그인 수단 ID (Better Auth 가 만드는 임의 문자열)';
--> statement-breakpoint
COMMENT ON COLUMN tb_accounts.user_id IS '회원 ID (tb_users.id)';
--> statement-breakpoint
COMMENT ON COLUMN tb_accounts.provider_id IS '로그인 수단 이름 (google 등)';
--> statement-breakpoint
COMMENT ON COLUMN tb_accounts.account_id IS '그 수단에서의 계정 ID (구글 계정 고유 번호)';
--> statement-breakpoint
COMMENT ON COLUMN tb_accounts.access_token IS '접근 토큰 (암호화해서 저장. 이 서비스는 읽지 않음)';
--> statement-breakpoint
COMMENT ON COLUMN tb_accounts.refresh_token IS '갱신 토큰 (암호화해서 저장. 이 서비스는 읽지 않음)';
--> statement-breakpoint
COMMENT ON COLUMN tb_accounts.id_token IS 'ID 토큰 (받은 그대로 저장. 이 서비스는 읽지 않음)';
--> statement-breakpoint
COMMENT ON COLUMN tb_accounts.access_token_expires_at IS '접근 토큰 만료 시각 (UTC)';
--> statement-breakpoint
COMMENT ON COLUMN tb_accounts.refresh_token_expires_at IS '갱신 토큰 만료 시각 (UTC)';
--> statement-breakpoint
COMMENT ON COLUMN tb_accounts.scope IS '허락받은 권한 범위 (쉼표로 이음)';
--> statement-breakpoint
COMMENT ON COLUMN tb_accounts.password IS '비밀번호 해시 (이메일 비밀번호 로그인용. 이 서비스는 쓰지 않아 늘 비어 있음)';
--> statement-breakpoint
COMMENT ON COLUMN tb_accounts.created_at IS '생성 시각 (UTC)';
--> statement-breakpoint
COMMENT ON COLUMN tb_accounts.created_by IS '생성 주체 (DB 역할 이름)';
--> statement-breakpoint
COMMENT ON COLUMN tb_accounts.updated_at IS '마지막 수정 시각 (UTC). 수정 전에는 생성 시각과 같음';
--> statement-breakpoint
COMMENT ON COLUMN tb_accounts.updated_by IS '마지막 수정 주체 (DB 역할 이름)';
--> statement-breakpoint
-- tb_verifications
COMMENT ON TABLE tb_verifications IS '잠깐 쓰고 버리는 확인 값. 구글 로그인 중에는 OAuth state 가 들어가고, 로그인이 끝나거나 만료되면 쓸모없음';
--> statement-breakpoint
COMMENT ON COLUMN tb_verifications.id IS '확인 값 ID (Better Auth 가 만드는 임의 문자열)';
--> statement-breakpoint
COMMENT ON COLUMN tb_verifications.identifier IS '확인 값을 찾는 이름 (OAuth state 문자열 등)';
--> statement-breakpoint
COMMENT ON COLUMN tb_verifications.value IS '확인 값';
--> statement-breakpoint
COMMENT ON COLUMN tb_verifications.expires_at IS '만료 시각 (UTC)';
--> statement-breakpoint
COMMENT ON COLUMN tb_verifications.created_at IS '생성 시각 (UTC)';
--> statement-breakpoint
COMMENT ON COLUMN tb_verifications.created_by IS '생성 주체 (DB 역할 이름)';
--> statement-breakpoint
COMMENT ON COLUMN tb_verifications.updated_at IS '마지막 수정 시각 (UTC). 수정 전에는 생성 시각과 같음';
--> statement-breakpoint
COMMENT ON COLUMN tb_verifications.updated_by IS '마지막 수정 주체 (DB 역할 이름)';
--> statement-breakpoint
-- 권한. 웹(Better Auth)이 로그인과 로그아웃 때 네 표에 행을 만들고 고치고 지우므로 쓰기 권한까지 준다.
-- 수집기는 이 표들을 쓰지 않으므로 권한을 주지 않는다.
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE tb_users TO dayone_web;
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE tb_sessions TO dayone_web;
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE tb_accounts TO dayone_web;
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE tb_verifications TO dayone_web;

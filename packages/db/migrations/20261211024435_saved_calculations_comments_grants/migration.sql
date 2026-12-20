-- Custom SQL migration file, put your code below! --
-- 저장한 계산 표(tb_saved_calculations)에 코멘트와 권한을 붙인다. 웹의 계산 저장 API 가 읽고 쓴다.
COMMENT ON TABLE tb_saved_calculations IS '저장한 계산. 회원이 계산기 입력값에 이름을 붙여 저장하면 1행 생기고, 회원이 지워지면 함께 지워짐';
--> statement-breakpoint
COMMENT ON COLUMN tb_saved_calculations.id IS '저장한 계산 ID (자동 증가)';
--> statement-breakpoint
COMMENT ON COLUMN tb_saved_calculations.user_id IS '회원 ID (tb_users.id)';
--> statement-breakpoint
COMMENT ON COLUMN tb_saved_calculations.calculator IS '계산기 (ai-cost AI 비용 계산기, fx 환율 계산기)';
--> statement-breakpoint
COMMENT ON COLUMN tb_saved_calculations.name IS '회원이 붙인 이름 (1~50자). 같은 회원의 같은 계산기 안에서는 겹치지 않음';
--> statement-breakpoint
COMMENT ON COLUMN tb_saved_calculations.query IS '계산기 주소의 ? 뒤 문자열 (? 는 빼고 저장, 500자 이하). 불러올 때 계산기 주소 뒤에 붙임';
--> statement-breakpoint
COMMENT ON COLUMN tb_saved_calculations.created_at IS '생성 시각 (UTC)';
--> statement-breakpoint
COMMENT ON COLUMN tb_saved_calculations.created_by IS '생성 주체 (DB 역할 이름)';
--> statement-breakpoint
COMMENT ON COLUMN tb_saved_calculations.updated_at IS '마지막 수정 시각 (UTC). 수정 전에는 생성 시각과 같음';
--> statement-breakpoint
COMMENT ON COLUMN tb_saved_calculations.updated_by IS '마지막 수정 주체 (DB 역할 이름)';
--> statement-breakpoint
-- 권한. 웹이 회원의 저장 목록을 읽고 저장, 고치기, 지우기를 하므로 쓰기 권한까지 준다.
-- 수집기는 이 표를 쓰지 않으므로 권한을 주지 않는다.
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE tb_saved_calculations TO dayone_web;

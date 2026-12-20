-- Custom SQL migration file, put your code below! --
-- AI 모델 사용량 순위 작업(ai-usage)과 그 테이블(tb_ai_model_daily_tokens)을 더하면서 코멘트와 권한을 붙인다.
COMMENT ON COLUMN tb_collector_runs.job IS '작업 종류 (fx 환율, oil 유가, ai AI 모델 가격, ai-usage AI 모델 사용량 순위는 하루 1회. fx-backfill, oil-backfill 은 지난 기간 채우기로 손으로 돌림)';
--> statement-breakpoint
-- tb_ai_model_daily_tokens
COMMENT ON TABLE tb_ai_model_daily_tokens IS 'AI 모델 일별 사용량. OpenRouter 순위 데이터(rankings-daily, CC BY 4.0)의 날짜별 상위 50개 모델과 나머지 합계(other)';
--> statement-breakpoint
COMMENT ON COLUMN tb_ai_model_daily_tokens.usage_date IS '사용 날짜 (OpenRouter 가 준 날짜 그대로)';
--> statement-breakpoint
COMMENT ON COLUMN tb_ai_model_daily_tokens.model_slug IS 'OpenRouter 모델 이름 (model_permaslug 그대로). 나머지 합계는 other, 무료 모델은 :free 로 끝남';
--> statement-breakpoint
COMMENT ON COLUMN tb_ai_model_daily_tokens.total_tokens IS '그날 OpenRouter 에서 이 모델이 쓴 토큰 수 (원본 total_tokens 그대로)';
--> statement-breakpoint
COMMENT ON COLUMN tb_ai_model_daily_tokens.run_id IS '이 값을 마지막으로 쓴 수집 실행 ID (tb_collector_runs.id)';
--> statement-breakpoint
COMMENT ON COLUMN tb_ai_model_daily_tokens.created_at IS '생성 시각 (UTC)';
--> statement-breakpoint
COMMENT ON COLUMN tb_ai_model_daily_tokens.created_by IS '생성 주체 (DB 역할 이름)';
--> statement-breakpoint
COMMENT ON COLUMN tb_ai_model_daily_tokens.updated_at IS '마지막 수정 시각 (UTC). 수정 전에는 생성 시각과 같음';
--> statement-breakpoint
COMMENT ON COLUMN tb_ai_model_daily_tokens.updated_by IS '마지막 수정 주체 (DB 역할 이름)';
--> statement-breakpoint
-- 권한. 수집기는 받은 날짜의 행을 응답과 같게 맞추면서 응답에서 빠진 행을 지우므로 DELETE 까지 준다.
GRANT SELECT ON TABLE tb_ai_model_daily_tokens TO dayone_web;
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE tb_ai_model_daily_tokens TO dayone_collector;

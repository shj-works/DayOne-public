-- 지표.AI 테이블 코멘트와 역할 권한, 환율 지표 시드. Drizzle 스키마로 선언할 수 없어서 커스텀 마이그레이션으로 둔다.
-- tb_collector_runs 는 작업 종류가 fx, oil, ai 로 바뀌어 코멘트 3개를 고쳐 쓴다.

-- tb_collector_runs
COMMENT ON COLUMN tb_collector_runs.job IS '작업 종류 (fx 환율, oil 유가, ai AI 모델 가격). 모두 하루 1회';
--> statement-breakpoint
COMMENT ON COLUMN tb_collector_runs.slot_at IS '슬롯 시작 시각 (UTC). 모든 작업이 KST 0시';
--> statement-breakpoint
COMMENT ON COLUMN tb_collector_runs.api_calls IS '외부 API 호출 수';
--> statement-breakpoint

-- tb_indicators
COMMENT ON TABLE tb_indicators IS '대시보드에 보여 줄 경제 지표. 표시 이름과 단위는 화면 번역 파일에서 code 로 찾음';
--> statement-breakpoint
COMMENT ON COLUMN tb_indicators.id IS '지표 ID';
--> statement-breakpoint
COMMENT ON COLUMN tb_indicators.code IS '지표 코드. 화면 번역 키와 URL 에 씀 (영문 소문자, 숫자, 하이픈)';
--> statement-breakpoint
COMMENT ON COLUMN tb_indicators.category IS '분류 (fx 환율, oil 유가)';
--> statement-breakpoint
COMMENT ON COLUMN tb_indicators.source IS '출처 (koreaexim 한국수출입은행, eia 미국 에너지정보청)';
--> statement-breakpoint
COMMENT ON COLUMN tb_indicators.source_key IS '출처에서 쓰는 키. koreaexim 은 cur_unit, eia 는 시리즈 ID';
--> statement-breakpoint
COMMENT ON COLUMN tb_indicators.currency IS '값의 통화 (ISO 4217 세 글자)';
--> statement-breakpoint
COMMENT ON COLUMN tb_indicators.created_at IS '생성 시각 (UTC)';
--> statement-breakpoint
COMMENT ON COLUMN tb_indicators.created_by IS '생성 주체 (DB 역할 이름)';
--> statement-breakpoint
COMMENT ON COLUMN tb_indicators.updated_at IS '마지막 수정 시각 (UTC). 수정 전에는 생성 시각과 같음';
--> statement-breakpoint
COMMENT ON COLUMN tb_indicators.updated_by IS '마지막 수정 주체 (DB 역할 이름)';
--> statement-breakpoint

-- tb_indicator_daily_values
COMMENT ON TABLE tb_indicator_daily_values IS '지표의 날짜별 값. 출처 기준일 하루에 1행이고 출처가 값을 고치면 덮어씀';
--> statement-breakpoint
COMMENT ON COLUMN tb_indicator_daily_values.indicator_id IS '지표 ID (tb_indicators.id)';
--> statement-breakpoint
COMMENT ON COLUMN tb_indicator_daily_values.value_date IS '출처의 기준일 (환율은 고시일, 유가는 거래일)';
--> statement-breakpoint
COMMENT ON COLUMN tb_indicator_daily_values.value IS '지표 값. 환율은 원화 매매기준율(JPY 는 100엔당), 유가는 배럴당 달러. 음수 가능';
--> statement-breakpoint
COMMENT ON COLUMN tb_indicator_daily_values.run_id IS '이 값을 마지막으로 쓴 수집 실행 ID (tb_collector_runs.id)';
--> statement-breakpoint
COMMENT ON COLUMN tb_indicator_daily_values.created_at IS '생성 시각 (UTC)';
--> statement-breakpoint
COMMENT ON COLUMN tb_indicator_daily_values.created_by IS '생성 주체 (DB 역할 이름)';
--> statement-breakpoint
COMMENT ON COLUMN tb_indicator_daily_values.updated_at IS '마지막 수정 시각 (UTC). 수정 전에는 생성 시각과 같음';
--> statement-breakpoint
COMMENT ON COLUMN tb_indicator_daily_values.updated_by IS '마지막 수정 주체 (DB 역할 이름)';
--> statement-breakpoint

-- tb_ai_models
COMMENT ON TABLE tb_ai_models IS 'AI 모델. LiteLLM 가격 파일(model_prices_and_context_window.json)의 항목 1개가 1행';
--> statement-breakpoint
COMMENT ON COLUMN tb_ai_models.id IS '모델 ID';
--> statement-breakpoint
COMMENT ON COLUMN tb_ai_models.model_key IS 'LiteLLM 항목 키 (원본 그대로)';
--> statement-breakpoint
COMMENT ON COLUMN tb_ai_models.provider IS '제공사 (LiteLLM litellm_provider). 원본에 없으면 NULL';
--> statement-breakpoint
COMMENT ON COLUMN tb_ai_models.mode IS '모드 (LiteLLM mode, 예: chat, embedding). 원본에 없으면 NULL';
--> statement-breakpoint
COMMENT ON COLUMN tb_ai_models.max_input_tokens IS '최대 입력 토큰 수. 원본에 없으면 NULL';
--> statement-breakpoint
COMMENT ON COLUMN tb_ai_models.max_output_tokens IS '최대 출력 토큰 수. 원본에 없으면 NULL';
--> statement-breakpoint
COMMENT ON COLUMN tb_ai_models.deprecation_date IS '제공사 지원 종료일. 원본에 없으면 NULL';
--> statement-breakpoint
COMMENT ON COLUMN tb_ai_models.first_seen_at IS '처음 수집된 시각 (UTC)';
--> statement-breakpoint
COMMENT ON COLUMN tb_ai_models.last_seen_at IS '마지막으로 수집된 시각 (UTC)';
--> statement-breakpoint
COMMENT ON COLUMN tb_ai_models.created_at IS '생성 시각 (UTC)';
--> statement-breakpoint
COMMENT ON COLUMN tb_ai_models.created_by IS '생성 주체 (DB 역할 이름)';
--> statement-breakpoint
COMMENT ON COLUMN tb_ai_models.updated_at IS '마지막 수정 시각 (UTC). 수정 전에는 생성 시각과 같음';
--> statement-breakpoint
COMMENT ON COLUMN tb_ai_models.updated_by IS '마지막 수정 주체 (DB 역할 이름)';
--> statement-breakpoint

-- tb_ai_model_prices
COMMENT ON TABLE tb_ai_model_prices IS 'AI 모델 토큰 가격 변경 이력. 직전 행과 가격이 하나라도 다를 때만 1행 추가';
--> statement-breakpoint
COMMENT ON COLUMN tb_ai_model_prices.model_id IS '모델 ID (tb_ai_models.id)';
--> statement-breakpoint
COMMENT ON COLUMN tb_ai_model_prices.slot_at IS '가격을 확인한 수집 슬롯 시작 시각 (UTC)';
--> statement-breakpoint
COMMENT ON COLUMN tb_ai_model_prices.run_id IS '이 행을 넣은 수집 실행 ID (tb_collector_runs.id)';
--> statement-breakpoint
COMMENT ON COLUMN tb_ai_model_prices.input_usd_per_token IS '입력 토큰 1개당 가격 (USD). 원본에 없으면 NULL';
--> statement-breakpoint
COMMENT ON COLUMN tb_ai_model_prices.output_usd_per_token IS '출력 토큰 1개당 가격 (USD). 원본에 없으면 NULL';
--> statement-breakpoint
COMMENT ON COLUMN tb_ai_model_prices.cache_read_usd_per_token IS '캐시 읽기 토큰 1개당 가격 (USD). 원본에 없으면 NULL';
--> statement-breakpoint
COMMENT ON COLUMN tb_ai_model_prices.cache_write_usd_per_token IS '캐시 쓰기 토큰 1개당 가격 (USD). 원본에 없으면 NULL';
--> statement-breakpoint
COMMENT ON COLUMN tb_ai_model_prices.created_at IS '생성 시각 (UTC)';
--> statement-breakpoint
COMMENT ON COLUMN tb_ai_model_prices.created_by IS '생성 주체 (DB 역할 이름)';
--> statement-breakpoint
COMMENT ON COLUMN tb_ai_model_prices.updated_at IS '마지막 수정 시각 (UTC). 수정 전에는 생성 시각과 같음';
--> statement-breakpoint
COMMENT ON COLUMN tb_ai_model_prices.updated_by IS '마지막 수정 주체 (DB 역할 이름)';
--> statement-breakpoint

-- 권한. 웹은 읽기만, 수집기는 테이블별로 필요한 것만 준다.
-- 웹 SELECT 는 기본 권한으로도 들어가지만, 마이그레이션을 다른 역할로 돌리는 환경에서도 같게 하려고 적어 둔다.
GRANT SELECT ON TABLE tb_indicators TO dayone_web;
--> statement-breakpoint
GRANT SELECT ON TABLE tb_indicators TO dayone_collector;
--> statement-breakpoint
GRANT SELECT ON TABLE tb_indicator_daily_values TO dayone_web;
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE ON TABLE tb_indicator_daily_values TO dayone_collector;
--> statement-breakpoint
GRANT SELECT ON TABLE tb_ai_models TO dayone_web;
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE ON TABLE tb_ai_models TO dayone_collector;
--> statement-breakpoint
GRANT SELECT ON TABLE tb_ai_model_prices TO dayone_web;
--> statement-breakpoint
GRANT SELECT, INSERT ON TABLE tb_ai_model_prices TO dayone_collector;
--> statement-breakpoint

-- 환율 지표 5개. 출처 키는 수출입은행 API 문서의 cur_unit 값이다.
-- 유가 2개(EIA)는 키를 받아 시리즈 ID 를 확인한 뒤 다음 마이그레이션에서 넣는다.
INSERT INTO tb_indicators (code, category, source, source_key, currency) VALUES
                                                                           ('usd-krw', 'fx', 'koreaexim', 'USD', 'KRW'),
                                                                           ('jpy100-krw', 'fx', 'koreaexim', 'JPY(100)', 'KRW'),
                                                                           ('eur-krw', 'fx', 'koreaexim', 'EUR', 'KRW'),
                                                                           ('cnh-krw', 'fx', 'koreaexim', 'CNH', 'KRW'),
                                                                           ('gbp-krw', 'fx', 'koreaexim', 'GBP', 'KRW');

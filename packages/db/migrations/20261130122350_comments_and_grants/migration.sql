-- 테이블과 컬럼 코멘트, 역할 권한. Drizzle 스키마로 선언할 수 없어서 커스텀 마이그레이션으로 둔다.
-- 역할 dayone_web, dayone_collector 는 마이그레이션 밖에서 먼저 만든다. 없으면 이 마이그레이션은 실패한다.

-- tb_part_groups
COMMENT ON TABLE tb_part_groups IS '부품 그룹(시세 종목). 같은 모델의 여러 상품을 묶은 단위';
--> statement-breakpoint
COMMENT ON COLUMN tb_part_groups.id IS '그룹 ID';
--> statement-breakpoint
COMMENT ON COLUMN tb_part_groups.category IS '카테고리 (cpu, gpu, mainboard, ram, ssd, psu, cooler, case)';
--> statement-breakpoint
COMMENT ON COLUMN tb_part_groups.slug IS 'URL 경로용 식별자 (영문 소문자, 숫자, 하이픈)';
--> statement-breakpoint
COMMENT ON COLUMN tb_part_groups.name IS '화면 표시 이름';
--> statement-breakpoint
COMMENT ON COLUMN tb_part_groups.search_query IS '네이버 쇼핑 검색어';
--> statement-breakpoint
COMMENT ON COLUMN tb_part_groups.is_active IS '수집 여부. false 면 수집만 멈추고 과거 시세는 유지';
--> statement-breakpoint
COMMENT ON COLUMN tb_part_groups.created_at IS '생성 시각 (UTC)';
--> statement-breakpoint
COMMENT ON COLUMN tb_part_groups.created_by IS '생성 주체 (DB 역할 이름)';
--> statement-breakpoint
COMMENT ON COLUMN tb_part_groups.updated_at IS '마지막 수정 시각 (UTC). 수정 전에는 생성 시각과 같음';
--> statement-breakpoint
COMMENT ON COLUMN tb_part_groups.updated_by IS '마지막 수정 주체 (DB 역할 이름)';
--> statement-breakpoint

-- tb_part_skus
COMMENT ON TABLE tb_part_skus IS '네이버 쇼핑 카탈로그 상품';
--> statement-breakpoint
COMMENT ON COLUMN tb_part_skus.id IS '상품 ID';
--> statement-breakpoint
COMMENT ON COLUMN tb_part_skus.group_id IS '소속 그룹 ID';
--> statement-breakpoint
COMMENT ON COLUMN tb_part_skus.naver_product_id IS '네이버 카탈로그 상품 ID (productType 1)';
--> statement-breakpoint
COMMENT ON COLUMN tb_part_skus.title IS '상품명 (네이버 응답의 HTML 태그 제거)';
--> statement-breakpoint
COMMENT ON COLUMN tb_part_skus.brand IS '브랜드 (없으면 NULL)';
--> statement-breakpoint
COMMENT ON COLUMN tb_part_skus.maker IS '제조사 (없으면 NULL)';
--> statement-breakpoint
COMMENT ON COLUMN tb_part_skus.status IS '집계 반영 상태 (pending 승인 대기, active 집계 반영, excluded 제외)';
--> statement-breakpoint
COMMENT ON COLUMN tb_part_skus.first_seen_at IS '처음 수집된 시각 (UTC)';
--> statement-breakpoint
COMMENT ON COLUMN tb_part_skus.last_seen_at IS '마지막으로 수집된 시각 (UTC)';
--> statement-breakpoint
COMMENT ON COLUMN tb_part_skus.created_at IS '생성 시각 (UTC)';
--> statement-breakpoint
COMMENT ON COLUMN tb_part_skus.created_by IS '생성 주체 (DB 역할 이름)';
--> statement-breakpoint
COMMENT ON COLUMN tb_part_skus.updated_at IS '마지막 수정 시각 (UTC). 수정 전에는 생성 시각과 같음';
--> statement-breakpoint
COMMENT ON COLUMN tb_part_skus.updated_by IS '마지막 수정 주체 (DB 역할 이름)';
--> statement-breakpoint

-- tb_collector_runs
COMMENT ON TABLE tb_collector_runs IS '수집 실행 기록. 작업별 슬롯당 1행';
--> statement-breakpoint
COMMENT ON COLUMN tb_collector_runs.id IS '실행 ID';
--> statement-breakpoint
COMMENT ON COLUMN tb_collector_runs.job IS '작업 종류 (ram 1시간 단위, parts 8시간 단위)';
--> statement-breakpoint
COMMENT ON COLUMN tb_collector_runs.slot_at IS '슬롯 시작 시각 (UTC). ram 은 매시 정각, parts 는 KST 0시, 8시, 16시';
--> statement-breakpoint
COMMENT ON COLUMN tb_collector_runs.status IS '상태 (running 실행 중, succeeded 성공, failed 실패)';
--> statement-breakpoint
COMMENT ON COLUMN tb_collector_runs.attempt IS '같은 슬롯 실행 횟수';
--> statement-breakpoint
COMMENT ON COLUMN tb_collector_runs.api_calls IS '네이버 API 호출 수';
--> statement-breakpoint
COMMENT ON COLUMN tb_collector_runs.started_at IS '마지막 시도 시작 시각 (UTC)';
--> statement-breakpoint
COMMENT ON COLUMN tb_collector_runs.finished_at IS '마지막 시도 종료 시각 (UTC). 실행 중이면 NULL';
--> statement-breakpoint
COMMENT ON COLUMN tb_collector_runs.error IS '실패 사유. 성공이면 NULL';
--> statement-breakpoint
COMMENT ON COLUMN tb_collector_runs.created_at IS '생성 시각 (UTC)';
--> statement-breakpoint
COMMENT ON COLUMN tb_collector_runs.created_by IS '생성 주체 (DB 역할 이름)';
--> statement-breakpoint
COMMENT ON COLUMN tb_collector_runs.updated_at IS '마지막 수정 시각 (UTC). 수정 전에는 생성 시각과 같음';
--> statement-breakpoint
COMMENT ON COLUMN tb_collector_runs.updated_by IS '마지막 수정 주체 (DB 역할 이름)';
--> statement-breakpoint

-- tb_price_observations
COMMENT ON TABLE tb_price_observations IS '상품별 최저가 관측치 (원본). 누가, 언제는 run_id 로 tb_collector_runs 에서 확인';
--> statement-breakpoint
COMMENT ON COLUMN tb_price_observations.run_id IS '수집 실행 ID';
--> statement-breakpoint
COMMENT ON COLUMN tb_price_observations.sku_id IS '상품 ID';
--> statement-breakpoint
COMMENT ON COLUMN tb_price_observations.lprice IS '네이버 최저가 (원)';
--> statement-breakpoint

-- tb_group_slot_prices
COMMENT ON TABLE tb_group_slot_prices IS '슬롯별 그룹 가격. 현재가와 시간 단위 차트의 원천';
--> statement-breakpoint
COMMENT ON COLUMN tb_group_slot_prices.group_id IS '그룹 ID';
--> statement-breakpoint
COMMENT ON COLUMN tb_group_slot_prices.slot_at IS '슬롯 시작 시각 (UTC)';
--> statement-breakpoint
COMMENT ON COLUMN tb_group_slot_prices.run_id IS '이 가격을 만든 수집 실행 ID';
--> statement-breakpoint
COMMENT ON COLUMN tb_group_slot_prices.price IS '그룹 가격 (원). active 상품 최저가에서 이상치를 뺀 중앙값';
--> statement-breakpoint
COMMENT ON COLUMN tb_group_slot_prices.sku_count IS '가격 계산에 쓴 상품 수';
--> statement-breakpoint
COMMENT ON COLUMN tb_group_slot_prices.created_at IS '생성 시각 (UTC)';
--> statement-breakpoint
COMMENT ON COLUMN tb_group_slot_prices.created_by IS '생성 주체 (DB 역할 이름)';
--> statement-breakpoint
COMMENT ON COLUMN tb_group_slot_prices.updated_at IS '마지막 수정 시각 (UTC). 수정 전에는 생성 시각과 같음';
--> statement-breakpoint
COMMENT ON COLUMN tb_group_slot_prices.updated_by IS '마지막 수정 주체 (DB 역할 이름)';
--> statement-breakpoint

-- tb_group_daily_prices
COMMENT ON TABLE tb_group_daily_prices IS '그룹 일별 시세 (KST 날짜 기준 시가, 고가, 저가, 종가)';
--> statement-breakpoint
COMMENT ON COLUMN tb_group_daily_prices.group_id IS '그룹 ID';
--> statement-breakpoint
COMMENT ON COLUMN tb_group_daily_prices.price_date IS '날짜 (KST)';
--> statement-breakpoint
COMMENT ON COLUMN tb_group_daily_prices.open_price IS '시가 (그날 첫 슬롯 가격, 원)';
--> statement-breakpoint
COMMENT ON COLUMN tb_group_daily_prices.high_price IS '고가 (그날 최고 슬롯 가격, 원)';
--> statement-breakpoint
COMMENT ON COLUMN tb_group_daily_prices.low_price IS '저가 (그날 최저 슬롯 가격, 원)';
--> statement-breakpoint
COMMENT ON COLUMN tb_group_daily_prices.close_price IS '종가 (그날 마지막 슬롯 가격, 원). 오늘은 최신 슬롯 가격';
--> statement-breakpoint
COMMENT ON COLUMN tb_group_daily_prices.slot_count IS '그날 반영된 슬롯 수';
--> statement-breakpoint
COMMENT ON COLUMN tb_group_daily_prices.created_at IS '생성 시각 (UTC)';
--> statement-breakpoint
COMMENT ON COLUMN tb_group_daily_prices.created_by IS '생성 주체 (DB 역할 이름)';
--> statement-breakpoint
COMMENT ON COLUMN tb_group_daily_prices.updated_at IS '마지막 수정 시각 (UTC). 수정 전에는 생성 시각과 같음';
--> statement-breakpoint
COMMENT ON COLUMN tb_group_daily_prices.updated_by IS '마지막 수정 주체 (DB 역할 이름)';
--> statement-breakpoint

-- tb_category_daily_indexes
COMMENT ON TABLE tb_category_daily_indexes IS '카테고리 일별 지수';
--> statement-breakpoint
COMMENT ON COLUMN tb_category_daily_indexes.category IS '카테고리 (cpu, gpu, mainboard, ram, ssd, psu, cooler, case)';
--> statement-breakpoint
COMMENT ON COLUMN tb_category_daily_indexes.price_date IS '날짜 (KST)';
--> statement-breakpoint
COMMENT ON COLUMN tb_category_daily_indexes.index_value IS '지수. 첫날 100, 전날 대비 그룹 종가 비율의 기하평균을 곱해 이어 감';
--> statement-breakpoint
COMMENT ON COLUMN tb_category_daily_indexes.group_count IS '계산에 쓴 그룹 수 (전날과 오늘 모두 종가가 있는 그룹). 0 이면 전날 지수를 그대로 씀';
--> statement-breakpoint
COMMENT ON COLUMN tb_category_daily_indexes.created_at IS '생성 시각 (UTC)';
--> statement-breakpoint
COMMENT ON COLUMN tb_category_daily_indexes.created_by IS '생성 주체 (DB 역할 이름)';
--> statement-breakpoint
COMMENT ON COLUMN tb_category_daily_indexes.updated_at IS '마지막 수정 시각 (UTC). 수정 전에는 생성 시각과 같음';
--> statement-breakpoint
COMMENT ON COLUMN tb_category_daily_indexes.updated_by IS '마지막 수정 주체 (DB 역할 이름)';
--> statement-breakpoint

-- 권한. 웹은 읽기만, 수집기는 테이블별로 필요한 것만 준다.
GRANT SELECT ON TABLE tb_part_groups TO dayone_web;
--> statement-breakpoint
GRANT SELECT ON TABLE tb_part_groups TO dayone_collector;
--> statement-breakpoint
GRANT SELECT ON TABLE tb_part_skus TO dayone_web;
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE ON TABLE tb_part_skus TO dayone_collector;
--> statement-breakpoint
GRANT SELECT ON TABLE tb_collector_runs TO dayone_web;
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE ON TABLE tb_collector_runs TO dayone_collector;
--> statement-breakpoint
GRANT SELECT ON TABLE tb_price_observations TO dayone_web;
--> statement-breakpoint
GRANT SELECT, INSERT, DELETE ON TABLE tb_price_observations TO dayone_collector;
--> statement-breakpoint
GRANT SELECT ON TABLE tb_group_slot_prices TO dayone_web;
--> statement-breakpoint
GRANT SELECT, INSERT, DELETE ON TABLE tb_group_slot_prices TO dayone_collector;
--> statement-breakpoint
GRANT SELECT ON TABLE tb_group_daily_prices TO dayone_web;
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE tb_group_daily_prices TO dayone_collector;
--> statement-breakpoint
GRANT SELECT ON TABLE tb_category_daily_indexes TO dayone_web;
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE tb_category_daily_indexes TO dayone_collector;
--> statement-breakpoint

-- 이 마이그레이션을 실행한 역할이 앞으로 만드는 테이블도 웹이 읽을 수 있게 한다.
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT ON TABLES TO dayone_web;

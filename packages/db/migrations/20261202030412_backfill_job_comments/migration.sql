-- Custom SQL migration file, put your code below! --
-- 지난 기간 작업(fx-backfill, oil-backfill)을 더하면서 tb_collector_runs 코멘트 2개를 고쳐 쓴다.
COMMENT ON COLUMN tb_collector_runs.job IS '작업 종류 (fx 환율, oil 유가, ai AI 모델 가격은 하루 1회. fx-backfill, oil-backfill 은 지난 기간 채우기로 손으로 돌림)';
--> statement-breakpoint
COMMENT ON COLUMN tb_collector_runs.slot_at IS '슬롯 시작 시각 (UTC). 매일 작업은 그날 KST 0시, 지난 기간 작업은 채운 구간 첫날 KST 0시';

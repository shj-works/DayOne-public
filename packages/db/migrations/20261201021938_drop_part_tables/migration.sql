ALTER TABLE "tb_part_skus" DROP CONSTRAINT "tb_part_skus_group_id_fk";--> statement-breakpoint
ALTER TABLE "tb_price_observations" DROP CONSTRAINT "tb_price_observations_sku_id_fk";--> statement-breakpoint
ALTER TABLE "tb_group_daily_prices" DROP CONSTRAINT "tb_group_daily_prices_group_id_fk";--> statement-breakpoint
ALTER TABLE "tb_group_slot_prices" DROP CONSTRAINT "tb_group_slot_prices_group_id_fk";--> statement-breakpoint
DROP TABLE "tb_part_groups";--> statement-breakpoint
DROP TABLE "tb_part_skus";--> statement-breakpoint
DROP TABLE "tb_price_observations";--> statement-breakpoint
DROP TABLE "tb_category_daily_indexes";--> statement-breakpoint
DROP TABLE "tb_group_daily_prices";--> statement-breakpoint
DROP TABLE "tb_group_slot_prices";
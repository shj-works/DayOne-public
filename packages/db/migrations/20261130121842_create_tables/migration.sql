CREATE TABLE "tb_part_groups" (
	"id" integer GENERATED ALWAYS AS IDENTITY (sequence name "tb_part_groups_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"category" text NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"search_query" text NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" text DEFAULT CURRENT_USER NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" text DEFAULT CURRENT_USER NOT NULL,
	CONSTRAINT "tb_part_groups_pk" PRIMARY KEY("id"),
	CONSTRAINT "tb_part_groups_category_slug_uk" UNIQUE("category","slug"),
	CONSTRAINT "tb_part_groups_category_ck" CHECK ("category" in ('cpu', 'gpu', 'mainboard', 'ram', 'ssd', 'psu', 'cooler', 'case')),
	CONSTRAINT "tb_part_groups_slug_ck" CHECK ("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
);
--> statement-breakpoint
CREATE TABLE "tb_part_skus" (
	"id" integer GENERATED ALWAYS AS IDENTITY (sequence name "tb_part_skus_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"group_id" integer NOT NULL,
	"naver_product_id" text NOT NULL CONSTRAINT "tb_part_skus_naver_product_id_uk" UNIQUE,
	"title" text NOT NULL,
	"brand" text,
	"maker" text,
	"status" text DEFAULT 'pending' NOT NULL,
	"first_seen_at" timestamp with time zone NOT NULL,
	"last_seen_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" text DEFAULT CURRENT_USER NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" text DEFAULT CURRENT_USER NOT NULL,
	CONSTRAINT "tb_part_skus_pk" PRIMARY KEY("id"),
	CONSTRAINT "tb_part_skus_status_ck" CHECK ("status" in ('pending', 'active', 'excluded'))
);
--> statement-breakpoint
CREATE TABLE "tb_collector_runs" (
	"id" integer GENERATED ALWAYS AS IDENTITY (sequence name "tb_collector_runs_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"job" text NOT NULL,
	"slot_at" timestamp with time zone NOT NULL,
	"status" text NOT NULL,
	"attempt" smallint DEFAULT 1 NOT NULL,
	"api_calls" integer DEFAULT 0 NOT NULL,
	"started_at" timestamp with time zone NOT NULL,
	"finished_at" timestamp with time zone,
	"error" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" text DEFAULT CURRENT_USER NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" text DEFAULT CURRENT_USER NOT NULL,
	CONSTRAINT "tb_collector_runs_pk" PRIMARY KEY("id"),
	CONSTRAINT "tb_collector_runs_job_slot_at_uk" UNIQUE("job","slot_at"),
	CONSTRAINT "tb_collector_runs_job_ck" CHECK ("job" in ('ram', 'parts')),
	CONSTRAINT "tb_collector_runs_status_ck" CHECK ("status" in ('running', 'succeeded', 'failed'))
);
--> statement-breakpoint
CREATE TABLE "tb_price_observations" (
	"run_id" integer,
	"sku_id" integer,
	"lprice" integer NOT NULL,
	CONSTRAINT "tb_price_observations_pk" PRIMARY KEY("run_id","sku_id"),
	CONSTRAINT "tb_price_observations_lprice_ck" CHECK ("lprice" > 0)
);
--> statement-breakpoint
CREATE TABLE "tb_category_daily_indexes" (
	"category" text,
	"price_date" date,
	"index_value" numeric(12,4) NOT NULL,
	"group_count" smallint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" text DEFAULT CURRENT_USER NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" text DEFAULT CURRENT_USER NOT NULL,
	CONSTRAINT "tb_category_daily_indexes_pk" PRIMARY KEY("category","price_date"),
	CONSTRAINT "tb_category_daily_indexes_category_ck" CHECK ("category" in ('cpu', 'gpu', 'mainboard', 'ram', 'ssd', 'psu', 'cooler', 'case'))
);
--> statement-breakpoint
CREATE TABLE "tb_group_daily_prices" (
	"group_id" integer,
	"price_date" date,
	"open_price" integer NOT NULL,
	"high_price" integer NOT NULL,
	"low_price" integer NOT NULL,
	"close_price" integer NOT NULL,
	"slot_count" smallint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" text DEFAULT CURRENT_USER NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" text DEFAULT CURRENT_USER NOT NULL,
	CONSTRAINT "tb_group_daily_prices_pk" PRIMARY KEY("group_id","price_date")
);
--> statement-breakpoint
CREATE TABLE "tb_group_slot_prices" (
	"group_id" integer,
	"slot_at" timestamp with time zone,
	"run_id" integer NOT NULL,
	"price" integer NOT NULL,
	"sku_count" smallint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" text DEFAULT CURRENT_USER NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" text DEFAULT CURRENT_USER NOT NULL,
	CONSTRAINT "tb_group_slot_prices_pk" PRIMARY KEY("group_id","slot_at")
);
--> statement-breakpoint
CREATE INDEX "tb_part_skus_group_id_idx" ON "tb_part_skus" ("group_id");--> statement-breakpoint
CREATE INDEX "tb_group_slot_prices_run_id_idx" ON "tb_group_slot_prices" ("run_id");--> statement-breakpoint
ALTER TABLE "tb_part_skus" ADD CONSTRAINT "tb_part_skus_group_id_fk" FOREIGN KEY ("group_id") REFERENCES "tb_part_groups"("id");--> statement-breakpoint
ALTER TABLE "tb_price_observations" ADD CONSTRAINT "tb_price_observations_run_id_fk" FOREIGN KEY ("run_id") REFERENCES "tb_collector_runs"("id");--> statement-breakpoint
ALTER TABLE "tb_price_observations" ADD CONSTRAINT "tb_price_observations_sku_id_fk" FOREIGN KEY ("sku_id") REFERENCES "tb_part_skus"("id");--> statement-breakpoint
ALTER TABLE "tb_group_daily_prices" ADD CONSTRAINT "tb_group_daily_prices_group_id_fk" FOREIGN KEY ("group_id") REFERENCES "tb_part_groups"("id");--> statement-breakpoint
ALTER TABLE "tb_group_slot_prices" ADD CONSTRAINT "tb_group_slot_prices_group_id_fk" FOREIGN KEY ("group_id") REFERENCES "tb_part_groups"("id");--> statement-breakpoint
ALTER TABLE "tb_group_slot_prices" ADD CONSTRAINT "tb_group_slot_prices_run_id_fk" FOREIGN KEY ("run_id") REFERENCES "tb_collector_runs"("id");
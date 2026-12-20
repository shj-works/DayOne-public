CREATE TABLE "tb_indicator_daily_values" (
	"indicator_id" integer,
	"value_date" date,
	"value" numeric NOT NULL,
	"run_id" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" text DEFAULT CURRENT_USER NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" text DEFAULT CURRENT_USER NOT NULL,
	CONSTRAINT "tb_indicator_daily_values_pk" PRIMARY KEY("indicator_id","value_date")
);
--> statement-breakpoint
CREATE TABLE "tb_indicators" (
	"id" integer GENERATED ALWAYS AS IDENTITY (sequence name "tb_indicators_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"code" text NOT NULL CONSTRAINT "tb_indicators_code_uk" UNIQUE,
	"category" text NOT NULL,
	"source" text NOT NULL,
	"source_key" text NOT NULL,
	"currency" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" text DEFAULT CURRENT_USER NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" text DEFAULT CURRENT_USER NOT NULL,
	CONSTRAINT "tb_indicators_pk" PRIMARY KEY("id"),
	CONSTRAINT "tb_indicators_source_source_key_uk" UNIQUE("source","source_key"),
	CONSTRAINT "tb_indicators_code_ck" CHECK ("code" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
	CONSTRAINT "tb_indicators_category_ck" CHECK ("category" in ('fx', 'oil')),
	CONSTRAINT "tb_indicators_source_ck" CHECK ("source" in ('koreaexim', 'eia')),
	CONSTRAINT "tb_indicators_currency_ck" CHECK ("currency" ~ '^[A-Z]{3}$')
);
--> statement-breakpoint
CREATE TABLE "tb_ai_model_prices" (
	"model_id" integer,
	"slot_at" timestamp with time zone,
	"run_id" integer NOT NULL,
	"input_usd_per_token" numeric,
	"output_usd_per_token" numeric,
	"cache_read_usd_per_token" numeric,
	"cache_write_usd_per_token" numeric,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" text DEFAULT CURRENT_USER NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" text DEFAULT CURRENT_USER NOT NULL,
	CONSTRAINT "tb_ai_model_prices_pk" PRIMARY KEY("model_id","slot_at"),
	CONSTRAINT "tb_ai_model_prices_input_usd_per_token_ck" CHECK ("input_usd_per_token" >= 0),
	CONSTRAINT "tb_ai_model_prices_output_usd_per_token_ck" CHECK ("output_usd_per_token" >= 0),
	CONSTRAINT "tb_ai_model_prices_cache_read_usd_per_token_ck" CHECK ("cache_read_usd_per_token" >= 0),
	CONSTRAINT "tb_ai_model_prices_cache_write_usd_per_token_ck" CHECK ("cache_write_usd_per_token" >= 0)
);
--> statement-breakpoint
CREATE TABLE "tb_ai_models" (
	"id" integer GENERATED ALWAYS AS IDENTITY (sequence name "tb_ai_models_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"model_key" text NOT NULL CONSTRAINT "tb_ai_models_model_key_uk" UNIQUE,
	"provider" text,
	"mode" text,
	"max_input_tokens" integer,
	"max_output_tokens" integer,
	"deprecation_date" date,
	"first_seen_at" timestamp with time zone NOT NULL,
	"last_seen_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" text DEFAULT CURRENT_USER NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" text DEFAULT CURRENT_USER NOT NULL,
	CONSTRAINT "tb_ai_models_pk" PRIMARY KEY("id")
);
--> statement-breakpoint
ALTER TABLE "tb_indicator_daily_values" ADD CONSTRAINT "tb_indicator_daily_values_indicator_id_fk" FOREIGN KEY ("indicator_id") REFERENCES "tb_indicators"("id");--> statement-breakpoint
ALTER TABLE "tb_indicator_daily_values" ADD CONSTRAINT "tb_indicator_daily_values_run_id_fk" FOREIGN KEY ("run_id") REFERENCES "tb_collector_runs"("id");--> statement-breakpoint
ALTER TABLE "tb_ai_model_prices" ADD CONSTRAINT "tb_ai_model_prices_model_id_fk" FOREIGN KEY ("model_id") REFERENCES "tb_ai_models"("id");--> statement-breakpoint
ALTER TABLE "tb_ai_model_prices" ADD CONSTRAINT "tb_ai_model_prices_run_id_fk" FOREIGN KEY ("run_id") REFERENCES "tb_collector_runs"("id");--> statement-breakpoint
ALTER TABLE "tb_collector_runs" DROP CONSTRAINT "tb_collector_runs_job_ck", ADD CONSTRAINT "tb_collector_runs_job_ck" CHECK ("job" in ('fx', 'oil', 'ai'));
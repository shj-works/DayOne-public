CREATE TABLE "tb_ai_model_daily_tokens" (
	"usage_date" date,
	"model_slug" text,
	"total_tokens" bigint NOT NULL,
	"run_id" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" text DEFAULT CURRENT_USER NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" text DEFAULT CURRENT_USER NOT NULL,
	CONSTRAINT "tb_ai_model_daily_tokens_pk" PRIMARY KEY("usage_date","model_slug"),
	CONSTRAINT "tb_ai_model_daily_tokens_total_tokens_ck" CHECK ("total_tokens" >= 0)
);
--> statement-breakpoint
ALTER TABLE "tb_ai_model_daily_tokens" ADD CONSTRAINT "tb_ai_model_daily_tokens_run_id_fk" FOREIGN KEY ("run_id") REFERENCES "tb_collector_runs"("id");--> statement-breakpoint
ALTER TABLE "tb_collector_runs" DROP CONSTRAINT "tb_collector_runs_job_ck", ADD CONSTRAINT "tb_collector_runs_job_ck" CHECK ("job" in ('fx', 'oil', 'ai', 'ai-usage', 'fx-backfill', 'oil-backfill'));
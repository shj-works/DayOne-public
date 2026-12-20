CREATE TABLE "tb_saved_calculations" (
	"id" integer GENERATED ALWAYS AS IDENTITY (sequence name "tb_saved_calculations_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"user_id" text NOT NULL,
	"calculator" text NOT NULL,
	"name" text NOT NULL,
	"query" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" text DEFAULT CURRENT_USER NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" text DEFAULT CURRENT_USER NOT NULL,
	CONSTRAINT "tb_saved_calculations_pk" PRIMARY KEY("id"),
	CONSTRAINT "tb_saved_calculations_user_id_calculator_name_uk" UNIQUE("user_id","calculator","name"),
	CONSTRAINT "tb_saved_calculations_calculator_ck" CHECK ("calculator" in ('ai-cost', 'fx')),
	CONSTRAINT "tb_saved_calculations_name_ck" CHECK (char_length("name") BETWEEN 1 AND 50),
	CONSTRAINT "tb_saved_calculations_query_ck" CHECK (char_length("query") <= 500)
);
--> statement-breakpoint
ALTER TABLE "tb_saved_calculations" ADD CONSTRAINT "tb_saved_calculations_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "tb_users"("id") ON DELETE CASCADE;
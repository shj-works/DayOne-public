CREATE TABLE "tb_accounts" (
	"id" text,
	"user_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"account_id" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp with time zone,
	"refresh_token_expires_at" timestamp with time zone,
	"scope" text,
	"password" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" text DEFAULT CURRENT_USER NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" text DEFAULT CURRENT_USER NOT NULL,
	CONSTRAINT "tb_accounts_pk" PRIMARY KEY("id"),
	CONSTRAINT "tb_accounts_provider_id_account_id_uk" UNIQUE("provider_id","account_id")
);
--> statement-breakpoint
CREATE TABLE "tb_sessions" (
	"id" text,
	"user_id" text NOT NULL,
	"token" text NOT NULL CONSTRAINT "tb_sessions_token_uk" UNIQUE,
	"expires_at" timestamp with time zone NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" text DEFAULT CURRENT_USER NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" text DEFAULT CURRENT_USER NOT NULL,
	CONSTRAINT "tb_sessions_pk" PRIMARY KEY("id")
);
--> statement-breakpoint
CREATE TABLE "tb_users" (
	"id" text,
	"name" text NOT NULL,
	"email" text NOT NULL CONSTRAINT "tb_users_email_uk" UNIQUE,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"approval_status" text DEFAULT 'pending' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" text DEFAULT CURRENT_USER NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" text DEFAULT CURRENT_USER NOT NULL,
	CONSTRAINT "tb_users_pk" PRIMARY KEY("id"),
	CONSTRAINT "tb_users_approval_status_ck" CHECK ("approval_status" in ('pending', 'approved', 'blocked'))
);
--> statement-breakpoint
CREATE TABLE "tb_verifications" (
	"id" text,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" text DEFAULT CURRENT_USER NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" text DEFAULT CURRENT_USER NOT NULL,
	CONSTRAINT "tb_verifications_pk" PRIMARY KEY("id")
);
--> statement-breakpoint
CREATE INDEX "tb_accounts_user_id_idx" ON "tb_accounts" ("user_id");--> statement-breakpoint
CREATE INDEX "tb_sessions_user_id_idx" ON "tb_sessions" ("user_id");--> statement-breakpoint
CREATE INDEX "tb_verifications_identifier_idx" ON "tb_verifications" ("identifier");--> statement-breakpoint
ALTER TABLE "tb_accounts" ADD CONSTRAINT "tb_accounts_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "tb_users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "tb_sessions" ADD CONSTRAINT "tb_sessions_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "tb_users"("id") ON DELETE CASCADE;
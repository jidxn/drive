CREATE TABLE "app_user" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"auth_uid" text NOT NULL,
	"name" text,
	"email" text,
	"phone" text,
	"photo_url" text,
	"last_sign_in_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "app_user_auth_uid_unique" UNIQUE("auth_uid")
);
--> statement-breakpoint
CREATE INDEX "app_user_email_idx" ON "app_user" USING btree ("email");
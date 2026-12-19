CREATE TABLE "service" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"category" text,
	"summary" text,
	"description" text,
	"duration_minutes" integer DEFAULT 60 NOT NULL,
	"base_price_minor" integer DEFAULT 0 NOT NULL,
	"price_is_from" boolean DEFAULT false NOT NULL,
	"icon" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "service_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "service_booking" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"booking_number" text NOT NULL,
	"customer_id" uuid,
	"buyer_user_id" uuid,
	"customer_name" text NOT NULL,
	"customer_email" text,
	"customer_phone" text NOT NULL,
	"vehicle_description" text NOT NULL,
	"scheduled_at" timestamp with time zone NOT NULL,
	"duration_minutes" integer NOT NULL,
	"status" text DEFAULT 'requested' NOT NULL,
	"source" text DEFAULT 'online' NOT NULL,
	"estimated_total_minor" integer DEFAULT 0 NOT NULL,
	"customer_notes" text,
	"internal_notes" text,
	"access_token" text NOT NULL,
	"reminder_sent_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "service_booking_booking_number_unique" UNIQUE("booking_number")
);
--> statement-breakpoint
CREATE TABLE "service_booking_item" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"booking_id" uuid NOT NULL,
	"service_id" uuid,
	"service_name" text NOT NULL,
	"price_minor" integer NOT NULL,
	"duration_minutes" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "work_order" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"work_order_number" text NOT NULL,
	"booking_id" uuid,
	"customer_id" uuid,
	"customer_name" text NOT NULL,
	"vehicle_description" text NOT NULL,
	"mileage_in" integer,
	"technician_user_id" uuid,
	"status" text DEFAULT 'open' NOT NULL,
	"complaint" text,
	"diagnosis" text,
	"labour_total_minor" integer DEFAULT 0 NOT NULL,
	"parts_total_minor" integer DEFAULT 0 NOT NULL,
	"total_amount_minor" integer DEFAULT 0 NOT NULL,
	"sale_id" uuid,
	"started_at" timestamp with time zone,
	"completed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "work_order_work_order_number_unique" UNIQUE("work_order_number")
);
--> statement-breakpoint
CREATE TABLE "work_order_item" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"work_order_id" uuid NOT NULL,
	"type" text NOT NULL,
	"product_id" uuid,
	"service_id" uuid,
	"description" text NOT NULL,
	"quantity" integer DEFAULT 1 NOT NULL,
	"unit_price_minor" integer NOT NULL,
	"subtotal_minor" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "service_booking" ADD CONSTRAINT "service_booking_customer_id_customer_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customer"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_booking" ADD CONSTRAINT "service_booking_buyer_user_id_app_user_id_fk" FOREIGN KEY ("buyer_user_id") REFERENCES "public"."app_user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_booking_item" ADD CONSTRAINT "service_booking_item_booking_id_service_booking_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."service_booking"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_booking_item" ADD CONSTRAINT "service_booking_item_service_id_service_id_fk" FOREIGN KEY ("service_id") REFERENCES "public"."service"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "work_order" ADD CONSTRAINT "work_order_booking_id_service_booking_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."service_booking"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "work_order" ADD CONSTRAINT "work_order_customer_id_customer_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customer"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "work_order" ADD CONSTRAINT "work_order_technician_user_id_app_user_id_fk" FOREIGN KEY ("technician_user_id") REFERENCES "public"."app_user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "work_order" ADD CONSTRAINT "work_order_sale_id_sale_id_fk" FOREIGN KEY ("sale_id") REFERENCES "public"."sale"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "work_order_item" ADD CONSTRAINT "work_order_item_work_order_id_work_order_id_fk" FOREIGN KEY ("work_order_id") REFERENCES "public"."work_order"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "work_order_item" ADD CONSTRAINT "work_order_item_product_id_product_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."product"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "work_order_item" ADD CONSTRAINT "work_order_item_service_id_service_id_fk" FOREIGN KEY ("service_id") REFERENCES "public"."service"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "service_is_active_idx" ON "service" USING btree ("is_active");--> statement-breakpoint
CREATE INDEX "service_booking_scheduled_at_idx" ON "service_booking" USING btree ("scheduled_at");--> statement-breakpoint
CREATE INDEX "service_booking_status_idx" ON "service_booking" USING btree ("status");--> statement-breakpoint
CREATE INDEX "service_booking_customer_id_idx" ON "service_booking" USING btree ("customer_id");--> statement-breakpoint
CREATE INDEX "service_booking_buyer_user_id_idx" ON "service_booking" USING btree ("buyer_user_id");--> statement-breakpoint
CREATE INDEX "service_booking_item_booking_id_idx" ON "service_booking_item" USING btree ("booking_id");--> statement-breakpoint
CREATE INDEX "work_order_status_idx" ON "work_order" USING btree ("status");--> statement-breakpoint
CREATE INDEX "work_order_technician_idx" ON "work_order" USING btree ("technician_user_id");--> statement-breakpoint
CREATE INDEX "work_order_customer_id_idx" ON "work_order" USING btree ("customer_id");--> statement-breakpoint
CREATE INDEX "work_order_item_work_order_id_idx" ON "work_order_item" USING btree ("work_order_id");
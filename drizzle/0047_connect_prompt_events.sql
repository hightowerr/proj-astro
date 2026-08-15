CREATE TYPE "public"."connect_prompt_event_type" AS ENUM('shown', 'clicked');--> statement-breakpoint
CREATE TYPE "public"."connect_prompt_trigger" AS ENUM('no_show', 'day_7_fallback');--> statement-breakpoint
CREATE TABLE "connect_prompt_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"shop_id" uuid NOT NULL,
	"event_type" "connect_prompt_event_type" NOT NULL,
	"trigger_type" "connect_prompt_trigger" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "connect_prompt_events" ADD CONSTRAINT "connect_prompt_events_shop_id_shops_id_fk" FOREIGN KEY ("shop_id") REFERENCES "public"."shops"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "connect_prompt_events_shop_id_idx" ON "connect_prompt_events" USING btree ("shop_id");

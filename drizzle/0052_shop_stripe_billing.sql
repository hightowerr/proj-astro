ALTER TABLE "shops" ADD COLUMN "stripe_customer_id" text;--> statement-breakpoint
ALTER TABLE "shops" ADD COLUMN "stripe_subscription_id" text;--> statement-breakpoint
CREATE UNIQUE INDEX "shops_stripe_customer_id_unique" ON "shops" USING btree ("stripe_customer_id") WHERE "shops"."stripe_customer_id" IS NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "shops_stripe_subscription_id_unique" ON "shops" USING btree ("stripe_subscription_id") WHERE "shops"."stripe_subscription_id" IS NOT NULL;
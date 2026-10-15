-- Sooner Alert: schema migration (#59)
-- Originally committed as 0045 on 2026-08-10 but never added to _journal.json,
-- so `drizzle-kit migrate` never applied it. Re-sequenced to 0049 and made
-- idempotent: environments that already received it via `db:push` are unchanged.
-- Creates soonerAlerts table, extends appointmentEventType enum,
-- adds priority window and vacancy guard columns to slotOpenings,
-- adds source column to slotOffers.

-- New enum for sooner alert lifecycle
DO $$ BEGIN
  CREATE TYPE "sooner_alert_status" AS ENUM ('active', 'matched', 'accepted', 'expired', 'cancelled');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
--> statement-breakpoint

-- Extend appointment event type enum with sooner swap vacated
ALTER TYPE "appointment_event_type" ADD VALUE IF NOT EXISTS 'sooner_swap_vacated';
--> statement-breakpoint

-- Add priority window and vacancy guard columns to slot_openings
ALTER TABLE "slot_openings" ADD COLUMN IF NOT EXISTS "priority_expires_at" timestamptz;
--> statement-breakpoint
ALTER TABLE "slot_openings" ADD COLUMN IF NOT EXISTS "exclude_customer_id" uuid REFERENCES "customers"("id") ON DELETE SET NULL;
--> statement-breakpoint

-- Update appointments source CHECK constraint to include sooner_swap
ALTER TABLE "appointments" DROP CONSTRAINT IF EXISTS "appointments_source_check";
--> statement-breakpoint
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_source_check" CHECK (source in ('web', 'slot_recovery', 'sooner_swap'));
--> statement-breakpoint

-- Add source column to slot_offers (default 'slot_recovery' for existing rows)
ALTER TABLE "slot_offers" ADD COLUMN IF NOT EXISTS "source" text DEFAULT 'slot_recovery';
--> statement-breakpoint

-- Create sooner_alerts table
CREATE TABLE IF NOT EXISTS "sooner_alerts" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "shop_id" uuid NOT NULL REFERENCES "shops"("id") ON DELETE CASCADE,
  "appointment_id" uuid NOT NULL REFERENCES "appointments"("id") ON DELETE CASCADE,
  "event_type_id" uuid NOT NULL REFERENCES "event_types"("id") ON DELETE CASCADE,
  "customer_id" uuid NOT NULL REFERENCES "customers"("id") ON DELETE CASCADE,
  "status" "sooner_alert_status" NOT NULL DEFAULT 'active',
  "matched_slot_opening_id" uuid REFERENCES "slot_openings"("id") ON DELETE SET NULL,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "matched_at" timestamptz,
  "accepted_at" timestamptz,
  "expired_at" timestamptz
);
--> statement-breakpoint

-- Indexes
CREATE UNIQUE INDEX IF NOT EXISTS "sooner_alerts_appointment_unique" ON "sooner_alerts" ("appointment_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "sooner_alerts_shop_status_idx" ON "sooner_alerts" ("shop_id", "status");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "sooner_alerts_customer_id_idx" ON "sooner_alerts" ("customer_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "sooner_alerts_event_type_idx" ON "sooner_alerts" ("event_type_id", "status");

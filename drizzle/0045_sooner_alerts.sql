-- Sooner Alert: schema migration
-- Creates soonerAlerts table, extends appointmentEventType enum,
-- adds priority window and vacancy guard columns to slotOpenings,
-- adds source column to slotOffers.

-- New enum for sooner alert lifecycle
CREATE TYPE "sooner_alert_status" AS ENUM ('active', 'matched', 'accepted', 'expired', 'cancelled');

-- Extend appointment event type enum with sooner swap vacated
ALTER TYPE "appointment_event_type" ADD VALUE IF NOT EXISTS 'sooner_swap_vacated';

-- Add priority window and vacancy guard columns to slot_openings
ALTER TABLE "slot_openings" ADD COLUMN "priority_expires_at" timestamptz;
ALTER TABLE "slot_openings" ADD COLUMN "exclude_customer_id" uuid REFERENCES "customers"("id") ON DELETE SET NULL;

-- Update appointments source CHECK constraint to include sooner_swap
ALTER TABLE "appointments" DROP CONSTRAINT IF EXISTS "appointments_source_check";
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_source_check" CHECK (source in ('web', 'slot_recovery', 'sooner_swap'));

-- Add source column to slot_offers (default 'slot_recovery' for existing rows)
ALTER TABLE "slot_offers" ADD COLUMN "source" text DEFAULT 'slot_recovery';

-- Create sooner_alerts table
CREATE TABLE "sooner_alerts" (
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

-- Indexes
CREATE UNIQUE INDEX "sooner_alerts_appointment_unique" ON "sooner_alerts" ("appointment_id");
CREATE INDEX "sooner_alerts_shop_status_idx" ON "sooner_alerts" ("shop_id", "status");
CREATE INDEX "sooner_alerts_customer_id_idx" ON "sooner_alerts" ("customer_id");
CREATE INDEX "sooner_alerts_event_type_idx" ON "sooner_alerts" ("event_type_id", "status");

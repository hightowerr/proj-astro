-- Add CHECK constraint on slot_offers.source to prevent invalid values
-- routing SMS replies to the wrong handler.
-- Originally 0046 (2026-08-10), never journaled; re-sequenced to 0050 (#59).
ALTER TABLE "slot_offers" DROP CONSTRAINT IF EXISTS "slot_offers_source_check";
--> statement-breakpoint
ALTER TABLE "slot_offers" ADD CONSTRAINT "slot_offers_source_check" CHECK (source in ('slot_recovery', 'sooner_alert'));

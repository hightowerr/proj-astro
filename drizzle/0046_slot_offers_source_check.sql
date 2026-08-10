-- Add CHECK constraint on slot_offers.source to prevent invalid values
-- routing SMS replies to the wrong handler.
ALTER TABLE "slot_offers" ADD CONSTRAINT "slot_offers_source_check" CHECK (source in ('slot_recovery', 'sooner_alert'));

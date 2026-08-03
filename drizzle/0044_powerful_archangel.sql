ALTER TABLE "appointments" ADD COLUMN "meet_link" text;--> statement-breakpoint
ALTER TABLE "event_types" ADD COLUMN "is_virtual" boolean DEFAULT false NOT NULL;
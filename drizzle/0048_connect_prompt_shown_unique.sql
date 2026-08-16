CREATE UNIQUE INDEX "connect_prompt_events_shown_unique" ON "connect_prompt_events" ("shop_id") WHERE event_type = 'shown';

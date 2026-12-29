# Friction — drizzle-kit names a migration by snapshot count, not journal index

- **Found**: 2026-12-03, #167 V1, adding two columns to `shops`.
- **What happened**: `drizzle-kit generate` wrote `0050_shop_stripe_billing.sql` and `meta/0050_snapshot.json`, while `0050_slot_offers_source_check.sql` already existed. The journal entry was correct (idx 50, after `0051`).
- **Root cause**: two hand-written migrations, `0050` and `0051`, have no snapshots. drizzle-kit derives the file prefix from the snapshot count. V0 checked only that `generate` emits nothing on an unchanged schema, which cannot reveal a prefix collision.
- **Fix applied**: renamed the SQL file, the snapshot and the journal tag to `0052`. `generate` is clean after it.
- **Root cause class**: PROJECT. A hand-written migration must still get a snapshot, or every later `generate` needs a manual rename.
- **Prevention**: after any `generate`, list `drizzle/*.sql` and confirm the new prefix is one above the highest existing file.

- **Recurred 2026-12-24 (#236 V1):** `generate` wrote `0051_job_leases`, colliding with `0051_payment_stripe_account_id`; renamed to `0053`. The 0050 and 0051 hand-written migrations still have no snapshots, so every `generate` will need this rename until someone adds them.

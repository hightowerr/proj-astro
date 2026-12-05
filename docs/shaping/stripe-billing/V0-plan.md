# V0 plan — migration snapshot repair (#167)

**Implements:** no UC flow. A prerequisite chore for V1. **Shape:** A. **Wave base:** set at TRIGGER.
**Gate:** the loop contract reads `shape:pending`. Do not implement before it reads `shape:approved`.

## Why

`drizzle/meta` holds snapshots up to `0049`, and the journal runs to `0051`. Current-issues records that
`drizzle-kit generate` re-emits migration `0048`. V1 adds two columns, so `generate` must emit only those.

## Steps

1. Run `pnpm drizzle-kit generate` on a clean tree, with no schema edit.
2. If it emits no SQL, record that, and the slice is done.
3. If it emits SQL, keep only the snapshot it writes. Delete the emitted SQL file and its journal entry.
4. Run `pnpm drizzle-kit generate` again. Confirm it emits nothing.

## Files to modify

| File | Change |
|------|--------|
| `drizzle/meta/<NNNN>_snapshot.json` | New snapshot that matches `schema.ts` at the wave base |
| `drizzle/meta/_journal.json` | Unchanged at the end of the slice |
| `docs/context/current-issues.md` | Mark the `0048` snapshot entry RESOLVED, with the commit |

## Done when

`pnpm drizzle-kit generate` emits no migration on an unchanged schema.

# Code Standards

## General

- Keep modules small and single-purpose.
- Fix root causes — do not layer workarounds.
- Do not mix unrelated concerns in one component or route.
- Respect the system boundaries defined in `architecture-context.md`.

## TypeScript

- Strict mode is required throughout the project.
- Avoid `any`; use explicit interfaces or narrowly scoped types.
- Validate unknown external input at system boundaries before trusting it.
- Use `interface` for object contracts.

## Next.js

- Default to React Server Components.
- Add `"use client"` only when the component needs browser interactivity, hooks, or real-time state.
- Keep route handlers focused on a single responsibility.
- Long-running work belongs in background tasks, not in request handlers.

## Brand Name

- Product name is **ShowUp** (camelCase S). Uppercase form: **SHOWUP**. Plan name: **ShowUp Pro**.
- The CSS token prefix `--al-*` (Atelier Light) is unrelated to the product name and does not change.
- Internal artifacts (`proj-astro` directory, Vercel deployment URLs) do not need renaming.

## Styling

- Use CSS custom property tokens defined in `globals.css` — no raw Tailwind color classes like `zinc-*` or hardcoded hex values.
- Reference tokens through their Tailwind utility names: `bg-base`, `text-copy-primary`, `border-surface-border`, `text-brand`, etc.
- Maintain the border radius scale: `rounded-xl` for small elements/controls, `rounded-3xl` for cards/sheets, `rounded-full` for pills.

## User-Facing Messages

- Derive a message from the condition it describes. Do not store it in state that a later action must
  remember to clear. A stored message outlives its condition the first time a code path forgets it (#84).
- Where a derivation needs a flag, make clearing the condition and resetting the flag **one function**. Two
  separate calls become one call the next author forgets.
- Guidance beneath a message travels with the message, as an optional field on the error value. Do not
  hard-code a second line into the component that renders the banner, or every error inherits advice written
  for one of them (#84: a payment failure told the customer to pick a different time slot).
- A message that names a corrective action must disappear when the user performs that action.

## API Routes

- Validate and parse request input before any logic runs.
- Enforce auth and project ownership checks before any mutation.
- Return consistent, predictable response shapes.
- Keep route handlers thin — push complexity into shared modules or background tasks.
- Server Actions return expected errors as `ActionResult` values, not thrown errors. Model the result as a discriminated union, for example `{ ok: true } | { ok: false; fieldErrors } | { ok: false; error }`, so the client can render the outcome. Throw only for unexpected failures. Auth and ownership failures keep throwing. Example: `AvailabilityActionResult` in `src/app/app/settings/availability/actions.ts`.

### Background job routes

A background job route is defined through `defineCronRoute` from `src/lib/cron-route.ts`:

```ts
async function run(req: Request) { /* the job's work */ }

const route = defineCronRoute(run);
export const GET = route.GET;
export const POST = route.POST;
```

Never export a bare `POST` from a job route. Vercel Cron requests a cron path with `GET`, so a
`POST`-only route is never invoked and answers 405. That defect hid every scheduled job for months
(#118). Assign the two exports separately, rather than destructuring inside the export statement, so the
framework's static analysis sees two named exports.

Do not write an inline secret check. `defineCronRoute` owns authorization for both transports.

A new job also needs a decision about its schedule. A job whose selection reaches rows older than today
stays out of `vercel.json` until an operator clears its backlog (architecture invariant 33).

## Domain Rules

- Service duration (`durationMinutes`) and calendar grid cadence (`slotMinutes`) are orthogonal. Do not add validation that couples them.
- `requireShopAuth()` is the standard dashboard auth function. Use `requireAuth()` only for billing pages (`/app/billing/*`) and shop creation (`/app` root). Never call `requireShopAuth()` from the app layout — it would redirect canceled users before they reach billing pages.
- Webhook dedup pattern: transaction wraps `insert(dedupTable).onConflictDoNothing().returning()` + length check + state update. Same pattern for Stripe (`processedStripeEvents`) and Polar (`processedPolarEvents`).
- Deferred email pattern: capture email data inside the transaction, send email OUTSIDE the transaction after commit. Email failure never rolls back state changes.

## Data and Storage

- Project metadata and relationships belong in PostgreSQL via Prisma.
- Canvas snapshots and generated specs belong in Vercel Blob; Prisma stores only the blob URL reference.
- Do not store large generated content directly in the database.
- Task run records are first-class relational data — treat ownership and run IDs as verified before any token issuance.

## Dependencies

- Pin auth, payments and ORM packages to an exact version. This covers `better-auth`, `@polar-sh/*`, `stripe`, `@stripe/*`, `drizzle-orm` and `drizzle-kit`.
- Use caret ranges for all other packages.
- Upgrade a pinned package in its own commit, and run the full test suite.

## Blocklist Grep

Run this check after every slice (CLAUDE.md rule 7). Run it from the slice branch, before merge.

```bash
pnpm blocklist
```

- Exit 0 is a pass. Exit 1 is a failure, and the script prints each blocked line.
- Exit 2 means the script has nothing to check. HEAD has no commits beyond the base.
- After merge, set the base to the commit before the merge: `BASE=<merge-commit>~1 pnpm blocklist`.
- The check blocks Deep Ledger `--color-*` tokens. Atelier Light `--al-*` tokens are the only permitted tokens.
- Add a pattern to `scripts/blocklist-grep.sh` when the team forbids a new pattern.

## Orphan Check

- A deletion must not leave a feature component, hook or route with no caller. VERIFY fails an orphan.
- Primitives in `src/components/ui/` are exempt. Keep an unused primitive until the team decides to remove it.

## File Organization

- `lib/` — shared infrastructure: Prisma client, auth helpers, utilities.
- `trigger/` — all durable background tasks and AI workflows.
- `components/` — UI composition only; no business logic.
- `app/api/` — route handlers for auth, triggering, and persistence.
- Name files after the responsibility they contain, not the technology.

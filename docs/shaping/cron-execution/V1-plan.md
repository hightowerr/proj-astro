# V1 Plan — Transport

**Use case:** [UC-2](../../use-cases/UC-2-scheduler-executes-a-job.md). **Criteria:** AC-16 to AC-23.
**Shape parts:** C1 (transport). **Depends on:** nothing.

## Structure

### New file: `src/lib/cron-route.ts`

```
type CronHandler = (req: Request) => Promise<Response>

authorizeCronRequest(req: Request): Response | null
  - reads process.env.CRON_SECRET
  - returns 500 JSON { error: "CRON_SECRET not configured" } when the secret is absent
  - reads the Authorization header, accepts `Bearer ${secret}`           (platform transport)
  - reads the x-cron-secret header, accepts an exact match              (manual transport)
  - returns 401 JSON { error: "Unauthorized" } when neither matches
  - returns null when either matches

defineCronRoute(handler: CronHandler): { GET: CronHandler; POST: CronHandler }
  - both methods call authorizeCronRequest first
  - both return the authorization response when it is not null
  - both call handler(req) otherwise
```

Use a timing-safe comparison for both transports, following the existing secret comparisons in
`src/lib/`. Keep the JSON error bodies byte-identical to the current ones, so the existing route tests
and `docs/MANUAL-TEST-SCRIPT.md` keep their expectations.

### Each of the 11 job routes

Routes: `resolve-outcomes`, `expire-offers`, `recompute-scores`, `recompute-no-show-stats`,
`send-email-reminders`, `send-reminders`, `send-confirmations`, `expire-confirmations`,
`scan-calendar-conflicts`, `connect-reengagement`, `expire-pending-recoveries`.

1. Rename `export async function POST(req: Request)` to `async function run(req: Request)`.
2. Delete that function's own secret block, which `authorizeCronRequest` now owns.
3. Keep the advisory lock, the work and the response exactly as they are.
4. Append:

```ts
const route = defineCronRoute(run);
export const GET = route.GET;
export const POST = route.POST;
```

Assign the two exports separately rather than destructuring in the export statement, so the framework's
static analysis sees two named exports.

5. Keep `export const runtime = "nodejs"`.
6. Keep each route's `CRON_HEADER` constant only if the route still reads it. Otherwise remove it.

`offer-loop` keeps its `x-internal-secret` guard and its `POST`-only shape. It is called in process, not
scheduled. `resend-booking-confirmation` stays as it is.

### Tests

New: `tests/anchored/uc-2-cron-execution.test.ts`, covering AC-16 to AC-23. Exercise
`defineCronRoute` directly with a constructed `Request` for AC-16 to AC-21, because the factory is the
authorization for every route. Import route modules only where a criterion needs one: AC-22, which
iterates them all, and AC-23, which needs the lock path to report a skip. Mock the database so no
criterion needs a live connection. (Drift D1, EVOLUTION: the plan first said to drive route modules for
every criterion, which would import eleven dependency trees per criterion.)

AC-22 iterates every route module under `src/app/api/jobs/`, excluding `offer-loop` and
`resend-booking-confirmation`, and asserts that both `GET` and `POST` are functions. This criterion is what
stops a future job from shipping with one method.

Existing: the seven `route.test.ts` files call `POST` directly. They keep working, because `POST` stays
exported with the same behaviour. Update any that construct a request without the custom header only if
the test asserted the old inline error shape.

## Gates

- `pnpm check` exits 0. (Drift D2, EVOLUTION: this slice also widened the `eslint.config.mjs` ignore to
  `tests/*/**/assets/**`, because Playwright recorder assets already in the tree failed the gate with 56
  errors. Friction logged with root cause CODEBASE.)
- `pnpm blocklist` passes.
- `pnpm test:anchored` passes, including the new file.
- The seven existing job route tests pass unchanged.

## Out of scope

- Any change to a job's selection or work (BR-4).
- `vercel.json`, which V2 owns.
- The offer loop's missing past-slot guard.

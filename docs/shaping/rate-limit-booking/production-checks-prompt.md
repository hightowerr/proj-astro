# Production checks — rate limit on booking writes (UC-7, #140, TC1 + TC2)

The UC-7 code is merged to master (PR #141, VERIFY V2 PASS WITH FLAGS). This is **not** a code verify —
AC-47 to AC-55 are green and the drift audit is closed. This closes the two production human checks that
keep #140 open. Build TC1, run it, start the TC2 watch, then flip enforcement and close #140.

## Ground truth to read first

- `docs/use-cases/UC-7-rate-limit-booking.md` (Human Checks TC1, TC2).
- `src/lib/rate-limit.ts` — `RATE_LIMIT_MODE` (default `log`), `RATE_LIMIT_POLICY` (per-IP 5/min + 20/hour,
  per-phone 3/hour), the guard runs **after** shop lookup and phone normalization, **before**
  `createAppointment`.
- `bruno/TC1 Cron reachability/` — the pattern to copy (a numbered `.bru` per request; env vars
  `baseUrl`, `cronSecret`, `vercelBypass` in `bruno/environments/{staging,production}.bru`).

## TC1 — build the Bruno case and run it on a preview

1. **Add a collection** `bruno/TC1 Rate limit booking/` following the cron collection's format
   (`meta`/`post`/`headers`/`assert`/`docs` blocks). Six requests to `{{baseUrl}}/api/bookings/create`, each
   the same valid body, numbered 01–06. Assert 01–05 do **not** return 429, and **06 returns 429 with a
   `Retry-After` header** (`res.status: eq 429`, `res.headers['retry-after']: isDefined`).

2. **Make it cost nothing.** The limiter counts a request before `createAppointment`, so a request that
   reaches the guard but then fails to book sends no SMS/email and creates no Stripe intent. Use a
   **disposable shop** and a **non-bookable slot** — a `startsAt` in the past (it passes the datetime format
   check, reaches the guard, then `createAppointment` rejects it). Requests 01–05 then return a booking error
   (not 429) with zero sends, and 06 returns 429 from the guard. Confirm in the deploy logs that no
   confirmation SMS/email fired. (Fallback if the shop setup makes a past slot awkward: deploy the preview
   with `TWILIO_TEST_MODE`/`STRIPE_MOCKED` so a real booking sends nothing — but the past-slot method is
   cleaner and needs no extra env.)

3. **Set the preview to enforce.** On the preview deployment only, set `RATE_LIMIT_MODE=enforce` and
   redeploy (production stays unset / `log` for the TC2 week). Point the Bruno `baseUrl` at the preview.
   The preview is deployment-protected, so load the `access-protected-vercel-deployment` skill or use
   `vercel curl` / the `vercelBypass` header, as the cron TC1 collection does.

4. **Run the six requests within one minute** (the per-IP window is 60s, max 5). Record each status. TC1
   passes when 06 is 429 with `Retry-After` and 01–05 are not 429.

## TC2 — the log-only week on production

Production ships with `RATE_LIMIT_MODE` unset, so it is in `log` mode now. Over the first week of real
traffic, watch the deploy logs for `[rate-limit] booking would-block` lines. TC2 passes when, over that
week, the logs show the limiter evaluating real callers and **no real customer is refused** (log mode
refuses nobody). If the logs show a legitimate customer near a cap, raise the relevant number in
`RATE_LIMIT_POLICY` before enforcing.

## Flip to enforce

After the TC2 week with no false positives, set `RATE_LIMIT_MODE=enforce` on production and redeploy. From
that point an over-cap caller gets a 429. This is the one-line operator switch the slice was built around —
no code change.

## Close out

- TC1 pass + TC2 observed clean + enforce flipped → **close #140** with the evidence (the Bruno run output
  and a log excerpt).
- Update the loop contract (UC-7 line → production-complete), the UC-7 status line, and append a work-log
  entry. Commit the Bruno collection on its own branch and open a PR (the collection is the TC1 artifact).

## Scope

This does not touch `src/lib/rate-limit.ts` or the routes — the behaviour is verified. If TC1 or TC2 reveals
a behaviour problem (not a policy-number tune), that is a new finding: log it to `docs/context/current-issues.md`
and raise it, do not patch silently.

# Drift: Deferred Connect — All Waves

5 divergences. 4 evolution / 1 shortcut. Ratio: 20% shortcuts.

---

## D1 — customerCount raw SQL instead of countDistinct

- Date: 2026-08-15
- Spec: 02-trigger-data-queries.md
- What diverged: Spec uses `countDistinct(appointments.customerId)` from drizzle-orm. Implementation uses `sql<number>\`count(distinct ${appointments.customerId})::int\``.
- Classification: EVOLUTION
- Why: Raw SQL matches the existing `sql<number>` pattern used by all other count queries in the same Promise.all block. Importing `countDistinct` would break the visual consistency of the query array.

## D2 — Sequential early returns instead of compound shouldShow

- Date: 2026-08-15
- Spec: 03-connect-card-visibility-gate.md
- What diverged: Spec defines `shouldShow = stripeOnboardingStatus !== "complete" && hasServices && hasAvailability && triggerFired`. Implementation uses sequential early-return guards (complete → suspended → !services → !availability → !triggerFired).
- Classification: EVOLUTION
- Why: Sequential guards match the existing connect-card.tsx pattern and produce clearer code per condition. Each guard has a distinct comment and return value.

## D3 — Endowment copy as h2 heading instead of paragraph

- Date: 2026-08-15
- Spec: 04-data-driven-copy.md
- What diverged: Spec shows endowment line as body paragraph text. Implementation renders it as the `<h2>` heading (font-weight 800, 17px).
- Classification: EVOLUTION
- Why: Matches the design prototype structure where the endowment line is the primary heading of the card, not subordinate body text.

## D4 — No shared getConnectTriggerState helper

- Date: 2026-08-15
- Spec: 05-appointments-banner-alignment.md
- What diverged: Spec recommends extracting noShowCount and trialDay queries into a shared helper. Implementation duplicates the queries inline in both dashboard/page.tsx and appointments/page.tsx. `getTrialDay()` helper also duplicated.
- Classification: SHORTCUT
- Why: Inline queries were faster to implement. Both pages already have different query structures (dashboard runs 8 parallel queries, appointments runs its own set). Extraction would require a new file and import for 2 consumers.

## D5 — Logging split into client components instead of inline hooks

- Date: 2026-08-15
- Spec: 07-prompt-event-logging.md
- What diverged: Spec places `useEffect` and onClick handler directly in connect-card.tsx. Implementation creates separate client components (ConnectPromptLogger, ConnectPromptCta) composed into the Server Component.
- Classification: EVOLUTION
- Why: connect-card.tsx is a Server Component. React hooks require client components. Splitting logging into focused client components follows the React Server Component composition pattern.

# Drift audit — legal pages (#175), one wave (V1–V3) at `5a11d24`

**Date:** 2026-12-06. **Spec:** `docs/shaping/legal-pages/specs/V1..V3`. **Phase:** DRIFT AUDIT.
**Base:** `984707d`. Audited the full `984707d..5a11d24` source diff against the specs and the V1–V3 plan
deviation tables, and scanned for divergences neither recorded.

**Result: 6 divergences, all EVOLUTION, 0 SHORTCUT, 0 behaviour.** Every acceptance criterion passes and the
VERIFY (`verify.md`) is PASS, so nothing here resets a gate. This matches the IMPLEMENT log's "6 structural
deviations, 0 behaviour" (the two plan tables double-count one shared item, D4 below).

## Divergences

| # | Level | What diverged | Class | Why |
|---|-------|---------------|-------|-----|
| D1 | SPEC (V3) | Booking privacy notice renders above the details-step **"Confirm booking"** submit only, not above the payment-step submit the spec flow ("above that button") could be read to require | EVOLUTION | Personal data (name, phone, email) is collected at the details step — the UK GDPR Art. 13 point of collection. The payment step collects card data inside Stripe's own form (a sub-processor with its own notice), after the ShowUp notice was already shown. AC-LP-11 asserts the notice precedes "Confirm booking" and passes. No Art-13 gap. (VERIFY § 6 accepted this.) |
| D2 | SPEC (V2) | `/contact` adds a paragraph telling customers to contact the **business** directly about the appointment itself, beyond the spec's listed "what to write about" topics | EVOLUTION | Mirrors terms Part B (ShowUp owns the booking system, the business owns the appointment); routes appointment questions away from the one support inbox. |
| D3 | PLAN (V1) | `loadLegalDocument` reads `legalDir()`, which honours a `LEGAL_CONTENT_DIR` override, not a hardcoded folder | EVOLUTION | Tests serve fixture files from a temp dir; mocking `node:fs` under `vi.resetModules` was unreliable. Production never sets the var; the publish guard still runs on whatever dir is read. |
| D4 | PLAN (V1 & V2) | `slugifyHeading` and `PRIVACY_RIGHTS_HREF` live in `src/lib/legal-slug.ts`, re-exported from `legal-documents.ts`, not in the page/loader as planned | EVOLUTION | Next forbids extra exports from a page file, and this keeps `node:fs` out of any client bundle. One slug rule now serves both the renderer's heading ids and every link into a legal page (gate review I4). |
| D5 | PLAN (V1) | Markdown tables render inside a `.legal-table-wrap` horizontal-scroll wrapper | EVOLUTION | Wide tables stay readable on a phone (R7). |
| D6 | PLAN (V1) | `remark-gfm` autolinks the support email in the body to a `mailto:` | EVOLUTION | GFM autolink behaviour; AC-LP-01 asserts the rendered link. |

## Nit (not a divergence, logged for RETRO)

- The sign-up agreement line's `<Link target="_blank">` to `/terms` and `/privacy` omits
  `rel="noopener noreferrer"`, which `BookingPrivacyNotice` includes on its own new-tab links. No security
  gap in practice — modern browsers imply `noopener` for `target="_blank"` — but the two new-tab link sites
  are inconsistent. Worth aligning when these components are next touched.

## Owed to RETRO

- Architecture-context update (from the slices doc): add `src/content/legal/` and the publish switch
  (`status: draft|published` + `assertPublishable` guard + `force-static` routes) to
  `docs/context/architecture-context.md` § Non-Obvious Routes.
- Carry the build-toolchain friction (`signals/friction/turbopack-font-fetch-flake-on-warm-build.md`) into
  the RETRO's friction review; decide whether a clean-cache step belongs in the standard build gate.

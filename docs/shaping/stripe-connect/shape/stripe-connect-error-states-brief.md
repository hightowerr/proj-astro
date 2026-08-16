# Design Brief: Stripe Connect Error States

**Date:** 2026-08-14
**Triggered by:** Production E2E test — user clicked "Connect with Stripe", saw spinner for 1.7s, then the button silently reappeared. No error, no guidance, no clue what happened. Vercel logs showed: *"You can only create new accounts if you've signed up for Connect."*

---

## Problem

The Stripe Connect flow has **zero error feedback**. When the API call fails — for any reason — the component silently reverts to the previous view. The user sees a spinner, then nothing changes. They have no idea:

- That something went wrong
- What went wrong
- What they need to do to fix it

This is true for **every** failure mode in the component, not just the Connect signup issue.

---

## Current behavior (all silent failures)

| Action | Failure mode | What user sees |
|--------|-------------|----------------|
| Click "Connect with Stripe" | Stripe Connect not activated on account | Spinner → silently reverts to start view |
| Click "Connect with Stripe" | Network error / 500 | Spinner → silently reverts to start view |
| Click "Connect with Stripe" | Auth session expired | Spinner → silently reverts to start view |
| Return from Stripe onboarding | Status poll fails 12 times | Shows "still verifying" (acceptable) |
| Click "Open Stripe Dashboard" | Dashboard link fetch fails | Button shows "Opening..." → resets, nothing opens |

**Affected file:** `src/components/settings/stripe-connect-card.tsx` — lines 716-738 (handleConnect), lines 740-753 (handleOpenDashboard)

---

## Proposed design

### 1. Error view state

Add an `error` view to the component with a clear, actionable message. The error view should:

- **Show what happened** — a short, human sentence (not a stack trace)
- **Show what to do** — a concrete next step the user can take
- **Let them retry** — always include a retry action

Visual treatment: use the same card layout as other views. Use `--al-status-negative` for the icon/accent. Keep the tone calm and helpful — this is onboarding, not a production outage.

### 2. Error categories

Map API errors to user-facing messages. Three categories:

| Error type | Heading | Body | Action |
|-----------|---------|------|--------|
| **Connect not activated** (Stripe returns "signed up for Connect" message) | Setup needed | Your Stripe account needs Connect enabled before you can accept deposits. This takes about 2 minutes. | [Enable Stripe Connect →] (link to `https://dashboard.stripe.com/connect`) + [Try again] button |
| **Network / server error** | Connection failed | We couldn't reach Stripe. Check your internet connection and try again. | [Try again] button |
| **Auth / session error** (401/403) | Session expired | Your login session expired. Refresh the page to continue. | [Refresh page] button |

### 3. API changes

The API route (`create-account/route.ts`) currently returns a generic `"Failed to create Stripe Connect account"` for all errors. It should return an error `code` so the frontend can differentiate:

```json
{ "error": "...", "code": "connect_not_activated" | "auth_error" | "stripe_error" }
```

Parse the Stripe error message server-side (line 79) to detect the "signed up for Connect" case and return the specific code.

### 4. Dashboard link error

When "Open Stripe Dashboard" fails silently (line 748-749), show a toast notification using the existing Sonner integration. Keep it simple: *"Couldn't open Stripe Dashboard. Try again."*

---

## Out of scope

- Stripe app verification (the "Google hasn't verified this app" warning on Calendar connect is a separate issue)
- Stripe Connect webhook failures (server-side, not user-facing)
- Redesigning the happy path (it works well)

---

## Reference

- **Component:** `src/components/settings/stripe-connect-card.tsx`
- **API route:** `src/app/api/settings/stripe-connect/create-account/route.ts`
- **Toast system:** Sonner — already integrated at `src/components/ui/sonner.tsx`
- **Design tokens:** `--al-status-negative` for error accent, `--al-surface-container-low` for info boxes
- **Production test recording:** `tests/number-40-connect.zip`

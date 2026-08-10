#!/usr/bin/env tsx

/**
 * Seed script: creates test data for browser verification of sooner-alert specs.
 * Covers:
 *   - Spec 03: Manage page — top-tier customer, manage token, various alert states
 *   - Spec 12: Dashboard — swapped-in (source=sooner_swap), vacated (resolutionReason=sooner_swap_vacated)
 *
 * Usage:  pnpm seed:verify
 * Login:  verify@example.com / VerifyTest123!
 *
 * Idempotent — safe to re-run.
 */

import "dotenv/config";

if (process.env.NODE_ENV === "production") {
  console.error("seed-verification.ts must not run in production.");
  process.exit(1);
}

import { createHash } from "crypto";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  user,
  account,
  shops,
  bookingSettings,
  shopHours,
  shopPolicies,
  eventTypes,
  policyVersions,
  customers,
  customerScores,
  appointments,
  payments,
  bookingManageTokens,
  slotOpenings,
  soonerAlerts,
  appointmentEvents,
} from "@/lib/schema";

// ─── Deterministic IDs ──────────────────────────────────────────────────────

const USER_ID = "seed-verify-user";
const ACCOUNT_ID = "seed-verify-account";
const SHOP_ID = "20000000-0000-4000-a000-000000000000";
const EVENT_TYPE_ID = "20000000-0000-4000-a000-00000000ee01";
const POLICY_VERSION_ID = "20000000-0000-4000-a000-00000000ff01";

// Customers
const CUSTOMER_TOP_ID = "20000000-0000-4000-a000-00000000c001"; // top tier
const CUSTOMER_NEUTRAL_ID = "20000000-0000-4000-a000-00000000c002"; // neutral tier
const CUSTOMER_RISK_ID = "20000000-0000-4000-a000-00000000c003"; // risk tier
const CUSTOMER_SWAPPED_IN_ID = "20000000-0000-4000-a000-00000000c004"; // swapped-in recipient
const CUSTOMER_VACATED_ID = "20000000-0000-4000-a000-00000000c005"; // vacated appointment owner

// Appointments
const APPT_TOP_NO_ALERT = "20000000-0000-4000-a000-00000000a001"; // spec 03 state 1A (off)
const APPT_TOP_ALERT_ACTIVE = "20000000-0000-4000-a000-00000000a002"; // spec 03 state 1B (active)
const APPT_TOP_ALERT_MATCHED = "20000000-0000-4000-a000-00000000a003"; // spec 03 state 1C (matched)
const APPT_NEUTRAL_NO_ALERT = "20000000-0000-4000-a000-00000000a004"; // spec 03 state 1D (hidden — neutral)
const APPT_CANCELLED = "20000000-0000-4000-a000-00000000a005"; // spec 03 state 3A (hidden — cancelled)
const APPT_ENDED = "20000000-0000-4000-a000-00000000a006"; // spec 03 state 3B (hidden — ended/settled)
const APPT_SWAPPED_IN = "20000000-0000-4000-a000-00000000a007"; // spec 12 state 1A (source=sooner_swap)
const APPT_VACATED = "20000000-0000-4000-a000-00000000a008"; // spec 12 state 1B (resolutionReason=sooner_swap_vacated)

// Slot opening that triggered the match
const SLOT_OPENING_ID = "20000000-0000-4000-a000-000000005001";

// Sooner alert IDs
const ALERT_ACTIVE_ID = "20000000-0000-4000-a000-000000000a01";
const ALERT_MATCHED_ID = "20000000-0000-4000-a000-000000000a02";

// Raw manage tokens (we store the hash; these are what go in URLs)
const RAW_TOKENS: Record<string, string> = {
  [APPT_TOP_NO_ALERT]: "verify-token-top-no-alert-000000000001",
  [APPT_TOP_ALERT_ACTIVE]: "verify-token-top-alert-active-0000002",
  [APPT_TOP_ALERT_MATCHED]: "verify-token-top-alert-matched-000003",
  [APPT_NEUTRAL_NO_ALERT]: "verify-token-neutral-no-alert-000004",
  [APPT_CANCELLED]: "verify-token-cancelled-00000000000005",
  [APPT_ENDED]: "verify-token-ended-0000000000000006",
  [APPT_SWAPPED_IN]: "verify-token-swapped-in-0000000000007",
  [APPT_VACATED]: "verify-token-vacated-000000000000008",
};

function hashToken(raw: string): string {
  return createHash("sha256").update(raw).digest("hex");
}

// ─── Helpers ────────────────────────────────────────────────────────────────

function daysFromNow(n: number): Date {
  const d = new Date();
  d.setDate(d.getDate() + n);
  d.setHours(14, 0, 0, 0);
  return d;
}

function daysAgo(n: number): Date {
  return daysFromNow(-n);
}

async function hashPasswordForAuth(password: string): Promise<string> {
  const { hashPassword } = await import("better-auth/crypto");
  return hashPassword(password);
}

// ─── Cleanup ────────────────────────────────────────────────────────────────

async function cleanup() {
  await db.delete(user).where(eq(user.id, USER_ID));
  console.log("  Cleaned up existing verify seed data.");
}

// ─── Seed ───────────────────────────────────────────────────────────────────

async function seed() {
  const password = "VerifyTest123!";
  const hashedPassword = await hashPasswordForAuth(password);
  const now = new Date();

  // 1. User + account
  await db.insert(user).values({
    id: USER_ID,
    name: "Verify User",
    email: "verify@example.com",
    emailVerified: true,
  });

  await db.insert(account).values({
    id: ACCOUNT_ID,
    accountId: USER_ID,
    providerId: "credential",
    userId: USER_ID,
    password: hashedPassword,
    createdAt: now,
    updatedAt: now,
  });

  // 2. Shop
  await db.insert(shops).values({
    id: SHOP_ID,
    ownerUserId: USER_ID,
    name: "Verify Test Shop",
    slug: "verify-test-shop",
    businessType: "hair",
    status: "active",
    stripeAccountId: "acct_verify_shop",
    stripeOnboardingStatus: "complete",
    stripeAccountCreatedAt: daysAgo(60),
  });

  // 3. Booking settings
  await db.insert(bookingSettings).values({
    shopId: SHOP_ID,
    slotMinutes: 60,
    timezone: "Europe/London",
  });

  // 4. Shop hours (Mon–Sat)
  for (let day = 1; day <= 6; day++) {
    await db.insert(shopHours).values({
      shopId: SHOP_ID,
      dayOfWeek: day,
      openTime: "09:00",
      closeTime: "18:00",
    });
  }

  // 5. Shop policy
  await db.insert(shopPolicies).values({
    shopId: SHOP_ID,
    currency: "GBP",
    paymentMode: "deposit",
    depositAmountCents: 2500,
    cancelCutoffMinutes: 1440,
    refundBeforeCutoff: true,
  });

  // 6. Event type
  await db.insert(eventTypes).values({
    id: EVENT_TYPE_ID,
    shopId: SHOP_ID,
    name: "Colour & Cut",
    durationMinutes: 60,
    isDefault: true,
  });

  // 7. Policy version (snapshot)
  await db.insert(policyVersions).values({
    id: POLICY_VERSION_ID,
    shopId: SHOP_ID,
    currency: "GBP",
    paymentMode: "deposit",
    depositAmountCents: 2500,
    cancelCutoffMinutes: 1440,
    refundBeforeCutoff: true,
  });

  // 8. Customers
  await db.insert(customers).values([
    {
      id: CUSTOMER_TOP_ID,
      shopId: SHOP_ID,
      fullName: "Alice Top-Tier",
      phone: "+447700900001",
      email: "alice@verify.test",
    },
    {
      id: CUSTOMER_NEUTRAL_ID,
      shopId: SHOP_ID,
      fullName: "Bob Neutral",
      phone: "+447700900002",
      email: "bob@verify.test",
    },
    {
      id: CUSTOMER_RISK_ID,
      shopId: SHOP_ID,
      fullName: "Carol Risk",
      phone: "+447700900003",
      email: "carol@verify.test",
    },
    {
      id: CUSTOMER_SWAPPED_IN_ID,
      shopId: SHOP_ID,
      fullName: "Dave SwappedIn",
      phone: "+447700900004",
      email: "dave@verify.test",
    },
    {
      id: CUSTOMER_VACATED_ID,
      shopId: SHOP_ID,
      fullName: "Eve Vacated",
      phone: "+447700900005",
      email: "eve@verify.test",
    },
  ]);

  // 9. Customer scores (tier assignments)
  await db.insert(customerScores).values([
    {
      customerId: CUSTOMER_TOP_ID,
      shopId: SHOP_ID,
      score: 85,
      tier: "top",
      windowDays: 180,
      stats: {
        settled: 8,
        voided: 0,
        refunded: 0,
        lateCancels: 0,
        lastActivityAt: daysAgo(5).toISOString(),
        voidedLast90Days: 0,
      },
    },
    {
      customerId: CUSTOMER_NEUTRAL_ID,
      shopId: SHOP_ID,
      score: 50,
      tier: "neutral",
      windowDays: 180,
      stats: {
        settled: 3,
        voided: 1,
        refunded: 0,
        lateCancels: 1,
        lastActivityAt: daysAgo(20).toISOString(),
        voidedLast90Days: 1,
      },
    },
    {
      customerId: CUSTOMER_RISK_ID,
      shopId: SHOP_ID,
      score: 10,
      tier: "risk",
      windowDays: 180,
      stats: {
        settled: 1,
        voided: 4,
        refunded: 0,
        lateCancels: 3,
        lastActivityAt: daysAgo(10).toISOString(),
        voidedLast90Days: 3,
      },
    },
    {
      customerId: CUSTOMER_SWAPPED_IN_ID,
      shopId: SHOP_ID,
      score: 90,
      tier: "top",
      windowDays: 180,
      stats: {
        settled: 10,
        voided: 0,
        refunded: 0,
        lateCancels: 0,
        lastActivityAt: daysAgo(2).toISOString(),
        voidedLast90Days: 0,
      },
    },
  ]);

  // 10. Appointments — all future-dated except ended/cancelled/vacated
  const futureBase = daysFromNow(14); // 2 weeks from now

  // a) Top-tier, no alert (state 1A — OFF)
  await db.insert(appointments).values({
    id: APPT_TOP_NO_ALERT,
    shopId: SHOP_ID,
    customerId: CUSTOMER_TOP_ID,
    startsAt: new Date(futureBase.getTime() + 0),
    endsAt: new Date(futureBase.getTime() + 60 * 60 * 1000),
    status: "booked",
    paymentStatus: "paid",
    paymentRequired: true,
    financialOutcome: "unresolved",
    source: "web",
    eventTypeId: EVENT_TYPE_ID,
    policyVersionId: POLICY_VERSION_ID,
  });

  // b) Top-tier, alert active (state 1B — ON, watching)
  const futureActive = daysFromNow(21);
  await db.insert(appointments).values({
    id: APPT_TOP_ALERT_ACTIVE,
    shopId: SHOP_ID,
    customerId: CUSTOMER_TOP_ID,
    startsAt: new Date(futureActive.getTime()),
    endsAt: new Date(futureActive.getTime() + 60 * 60 * 1000),
    status: "booked",
    paymentStatus: "paid",
    paymentRequired: true,
    financialOutcome: "unresolved",
    source: "web",
    eventTypeId: EVENT_TYPE_ID,
    policyVersionId: POLICY_VERSION_ID,
  });

  // c) Top-tier, alert matched (state 1C — SMS sent)
  const futureMatched = daysFromNow(28);
  await db.insert(appointments).values({
    id: APPT_TOP_ALERT_MATCHED,
    shopId: SHOP_ID,
    customerId: CUSTOMER_TOP_ID,
    startsAt: new Date(futureMatched.getTime()),
    endsAt: new Date(futureMatched.getTime() + 60 * 60 * 1000),
    status: "booked",
    paymentStatus: "paid",
    paymentRequired: true,
    financialOutcome: "unresolved",
    source: "web",
    eventTypeId: EVENT_TYPE_ID,
    policyVersionId: POLICY_VERSION_ID,
  });

  // d) Neutral-tier, no alert (state 1D — section hidden)
  const futureNeutral = daysFromNow(14);
  await db.insert(appointments).values({
    id: APPT_NEUTRAL_NO_ALERT,
    shopId: SHOP_ID,
    customerId: CUSTOMER_NEUTRAL_ID,
    startsAt: new Date(futureNeutral.getTime() + 2 * 60 * 60 * 1000),
    endsAt: new Date(futureNeutral.getTime() + 3 * 60 * 60 * 1000),
    status: "booked",
    paymentStatus: "paid",
    paymentRequired: true,
    financialOutcome: "unresolved",
    source: "web",
    eventTypeId: EVENT_TYPE_ID,
    policyVersionId: POLICY_VERSION_ID,
  });

  // e) Cancelled appointment (state 3A — section hidden)
  await db.insert(appointments).values({
    id: APPT_CANCELLED,
    shopId: SHOP_ID,
    customerId: CUSTOMER_TOP_ID,
    startsAt: daysFromNow(10),
    endsAt: new Date(daysFromNow(10).getTime() + 60 * 60 * 1000),
    status: "cancelled",
    cancelledAt: daysAgo(1),
    cancellationSource: "customer",
    paymentStatus: "unpaid",
    paymentRequired: false,
    financialOutcome: "voided",
    source: "web",
    eventTypeId: EVENT_TYPE_ID,
    policyVersionId: POLICY_VERSION_ID,
  });

  // f) Ended/settled appointment (state 3B — section hidden)
  await db.insert(appointments).values({
    id: APPT_ENDED,
    shopId: SHOP_ID,
    customerId: CUSTOMER_TOP_ID,
    startsAt: daysAgo(3),
    endsAt: new Date(daysAgo(3).getTime() + 60 * 60 * 1000),
    status: "ended",
    paymentStatus: "paid",
    paymentRequired: true,
    financialOutcome: "settled",
    resolvedAt: daysAgo(3),
    source: "web",
    eventTypeId: EVENT_TYPE_ID,
    policyVersionId: POLICY_VERSION_ID,
  });

  // g) Swapped-in appointment (spec 12 state 1A — source=sooner_swap)
  const futureSwapped = daysFromNow(7);
  await db.insert(appointments).values({
    id: APPT_SWAPPED_IN,
    shopId: SHOP_ID,
    customerId: CUSTOMER_SWAPPED_IN_ID,
    startsAt: new Date(futureSwapped.getTime()),
    endsAt: new Date(futureSwapped.getTime() + 60 * 60 * 1000),
    status: "booked",
    paymentStatus: "paid",
    paymentRequired: true,
    financialOutcome: "unresolved",
    source: "sooner_swap",
    eventTypeId: EVENT_TYPE_ID,
    policyVersionId: POLICY_VERSION_ID,
  });

  // h) Vacated appointment (spec 12 state 1B — resolutionReason=sooner_swap_vacated)
  await db.insert(appointments).values({
    id: APPT_VACATED,
    shopId: SHOP_ID,
    customerId: CUSTOMER_VACATED_ID,
    startsAt: daysFromNow(7),
    endsAt: new Date(daysFromNow(7).getTime() + 60 * 60 * 1000),
    status: "cancelled",
    cancelledAt: daysAgo(1),
    cancellationSource: "system",
    paymentStatus: "paid",
    paymentRequired: true,
    financialOutcome: "refunded",
    resolvedAt: daysAgo(1),
    resolutionReason: "sooner_swap_vacated",
    source: "web",
    eventTypeId: EVENT_TYPE_ID,
    policyVersionId: POLICY_VERSION_ID,
  });

  // 11. Payments (for appointments that required payment)
  await db.insert(payments).values([
    {
      shopId: SHOP_ID,
      appointmentId: APPT_TOP_NO_ALERT,
      provider: "stripe",
      amountCents: 2500,
      currency: "GBP",
      status: "succeeded",
      stripePaymentIntentId: "pi_verify_001",
      refundedAmountCents: 0,
    },
    {
      shopId: SHOP_ID,
      appointmentId: APPT_TOP_ALERT_ACTIVE,
      provider: "stripe",
      amountCents: 2500,
      currency: "GBP",
      status: "succeeded",
      stripePaymentIntentId: "pi_verify_002",
      refundedAmountCents: 0,
    },
    {
      shopId: SHOP_ID,
      appointmentId: APPT_TOP_ALERT_MATCHED,
      provider: "stripe",
      amountCents: 2500,
      currency: "GBP",
      status: "succeeded",
      stripePaymentIntentId: "pi_verify_003",
      refundedAmountCents: 0,
    },
    {
      shopId: SHOP_ID,
      appointmentId: APPT_NEUTRAL_NO_ALERT,
      provider: "stripe",
      amountCents: 2500,
      currency: "GBP",
      status: "succeeded",
      stripePaymentIntentId: "pi_verify_004",
      refundedAmountCents: 0,
    },
    {
      shopId: SHOP_ID,
      appointmentId: APPT_ENDED,
      provider: "stripe",
      amountCents: 2500,
      currency: "GBP",
      status: "succeeded",
      stripePaymentIntentId: "pi_verify_006",
      refundedAmountCents: 0,
    },
    {
      shopId: SHOP_ID,
      appointmentId: APPT_SWAPPED_IN,
      provider: "stripe",
      amountCents: 2500,
      currency: "GBP",
      status: "succeeded",
      stripePaymentIntentId: "pi_verify_007",
      refundedAmountCents: 0,
    },
    {
      shopId: SHOP_ID,
      appointmentId: APPT_VACATED,
      provider: "stripe",
      amountCents: 2500,
      currency: "GBP",
      status: "succeeded",
      stripePaymentIntentId: "pi_verify_008",
      refundedAmountCents: 2500,
      stripeRefundId: "re_verify_008",
      refundedAt: daysAgo(1),
    },
  ]);

  // 12. Slot opening (the earlier slot that triggered the match)
  await db.insert(slotOpenings).values({
    id: SLOT_OPENING_ID,
    shopId: SHOP_ID,
    startsAt: daysFromNow(7),
    endsAt: new Date(daysFromNow(7).getTime() + 60 * 60 * 1000),
    sourceAppointmentId: APPT_VACATED,
    eventTypeId: EVENT_TYPE_ID,
    status: "filled",
    excludeCustomerId: CUSTOMER_VACATED_ID,
    priorityExpiresAt: null,
  });

  // 13. Sooner Alerts
  // Active alert (state 1B)
  await db.insert(soonerAlerts).values({
    id: ALERT_ACTIVE_ID,
    shopId: SHOP_ID,
    appointmentId: APPT_TOP_ALERT_ACTIVE,
    eventTypeId: EVENT_TYPE_ID,
    customerId: CUSTOMER_TOP_ID,
    status: "active",
  });

  // Matched alert (state 1C — SMS sent, awaiting acceptance)
  await db.insert(soonerAlerts).values({
    id: ALERT_MATCHED_ID,
    shopId: SHOP_ID,
    appointmentId: APPT_TOP_ALERT_MATCHED,
    eventTypeId: EVENT_TYPE_ID,
    customerId: CUSTOMER_TOP_ID,
    status: "matched",
    matchedSlotOpeningId: SLOT_OPENING_ID,
    matchedAt: daysAgo(0), // matched just now
  });

  // Accepted alert for the swapped-in appointment (links back to original booking context)
  await db.insert(soonerAlerts).values({
    shopId: SHOP_ID,
    appointmentId: APPT_SWAPPED_IN,
    eventTypeId: EVENT_TYPE_ID,
    customerId: CUSTOMER_SWAPPED_IN_ID,
    status: "accepted",
    matchedSlotOpeningId: SLOT_OPENING_ID,
    matchedAt: daysAgo(1),
    acceptedAt: daysAgo(1),
  });

  // Appointment event for the vacated appointment
  await db.insert(appointmentEvents).values({
    shopId: SHOP_ID,
    appointmentId: APPT_VACATED,
    type: "sooner_swap_vacated",
    occurredAt: daysAgo(1),
    meta: { swappedToAppointmentId: APPT_SWAPPED_IN },
  });

  // 14. Manage tokens (stored as SHA256 hashes)
  const tokenEntries = Object.entries(RAW_TOKENS).map(([apptId, rawToken]) => ({
    appointmentId: apptId,
    tokenHash: hashToken(rawToken),
    expiresAt: daysFromNow(90),
  }));

  await db.insert(bookingManageTokens).values(tokenEntries);
}

// ─── Main ───────────────────────────────────────────────────────────────────

async function main() {
  console.log("Seeding verification data...\n");

  await cleanup();
  await seed();

  console.log("\nVerification seed data created:");
  console.log(`  User:  verify@example.com / VerifyTest123!`);
  console.log(`  Shop:  verify-test-shop (ID: ${SHOP_ID})\n`);

  console.log("  Manage page tokens (spec 03):");
  console.log(`  State 1A  (top, alert OFF):      /manage/${RAW_TOKENS[APPT_TOP_NO_ALERT]}`);
  console.log(`  State 1B  (top, alert ACTIVE):   /manage/${RAW_TOKENS[APPT_TOP_ALERT_ACTIVE]}`);
  console.log(`  State 1C  (top, alert MATCHED):  /manage/${RAW_TOKENS[APPT_TOP_ALERT_MATCHED]}`);
  console.log(`  State 1D  (neutral, hidden):     /manage/${RAW_TOKENS[APPT_NEUTRAL_NO_ALERT]}`);
  console.log(`  State 3A  (cancelled, hidden):   /manage/${RAW_TOKENS[APPT_CANCELLED]}`);
  console.log(`  State 3B  (ended, hidden):       /manage/${RAW_TOKENS[APPT_ENDED]}`);
  console.log(`  Swap 4A/B (swapped-in source):   /manage/${RAW_TOKENS[APPT_SWAPPED_IN]}`);

  console.log("\n  Appointment IDs (spec 12 — dashboard/detail page):");
  console.log(`  Swapped-in  (source=sooner_swap):                  ${APPT_SWAPPED_IN}`);
  console.log(`    → /app/appointments/${APPT_SWAPPED_IN}`);
  console.log(`  Vacated     (resolutionReason=sooner_swap_vacated): ${APPT_VACATED}`);
  console.log(`    → /app/appointments/${APPT_VACATED}`);

  console.log("\n  Other appointment IDs:");
  console.log(`  Top, no alert:     /app/appointments/${APPT_TOP_NO_ALERT}`);
  console.log(`  Top, active alert: /app/appointments/${APPT_TOP_ALERT_ACTIVE}`);
  console.log(`  Top, matched:      /app/appointments/${APPT_TOP_ALERT_MATCHED}`);

  process.exit(0);
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});

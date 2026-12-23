// VERIFY flag F3 (#230): scoring-evidence.ts states the no-show rule twice, as the
// `isNoShow` predicate and as the `noShowWhere` query condition. This test pins the
// two forms together over every status and void reason, so neither can drift alone.
import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { requirePostgresUrl } from "@/test/db-test-guard";

const hasPostgresUrl = Boolean(
  requirePostgresUrl("src/lib/__tests__/scoring-evidence-agreement.test.ts")
);

const [{ db }, { createShop }, schema, evidence] = await Promise.all([
  import("@/lib/db"),
  import("@/lib/queries/shops"),
  import("@/lib/schema"),
  import("@/lib/scoring-evidence"),
]);
const { appointments, customers, shops, user } = schema;
const { isNoShow, noShowWhere } = evidence;

const describeIf = hasPostgresUrl ? describe : describe.skip;

const STATUSES = ["booked", "ended", "cancelled", "pending"] as const;
const CASES: Array<{ outcome: "voided" | "settled"; reason: string | null }> = [
  { outcome: "voided", reason: "no_payment_required" },
  { outcome: "voided", reason: "payment_not_captured" },
  { outcome: "voided", reason: "cancelled_no_payment_captured" },
  { outcome: "voided", reason: "confirmation_expired" },
  { outcome: "voided", reason: "sooner_swap_vacated" },
  { outcome: "voided", reason: null },
  { outcome: "settled", reason: "payment_captured" },
];

let userId: string;
let shopId: string;
let customerId: string;

describeIf("noShowWhere agrees with isNoShow", () => {
  beforeAll(async () => {
    userId = randomUUID();
    await db.insert(user).values({
      id: userId,
      name: "Agreement",
      email: `agree_${userId}@example.com`,
      emailVerified: true,
    });
    const shop = await createShop({
      ownerUserId: userId,
      name: "Agreement Shop",
      slug: `agree-${userId.slice(0, 8)}`,
    });
    shopId = shop.id;
    customerId = randomUUID();
    await db.insert(customers).values({
      id: customerId,
      shopId,
      fullName: "Agreement Customer",
      phone: `+4478${Math.floor(Math.random() * 100_000_000).toString().padStart(8, "0")}`,
      email: `agree_${randomUUID()}@example.com`,
    });
  });

  afterAll(async () => {
    await db.delete(appointments).where(eq(appointments.shopId, shopId));
    await db.delete(customers).where(eq(customers.id, customerId));
    await db.delete(shops).where(eq(shops.id, shopId));
    await db.delete(user).where(eq(user.id, userId));
  });

  it("selects exactly the rows the predicate calls no-shows", async () => {
    const expected = new Set<string>();
    let minute = 0;
    for (const status of STATUSES) {
      for (const { outcome, reason } of CASES) {
        minute += 1;
        const startsAt = new Date(Date.UTC(2026, 0, 1, 9, 0) + minute * 60_000);
        const [row] = await db
          .insert(appointments)
          .values({
            shopId,
            customerId,
            startsAt,
            endsAt: new Date(startsAt.getTime() + 30 * 60_000),
            status,
            paymentRequired: true,
            paymentStatus: "unpaid",
            financialOutcome: outcome,
            resolutionReason: reason,
            resolvedAt: new Date(),
          })
          .returning({ id: appointments.id });
        if (row && isNoShow(status, outcome, reason)) expected.add(row.id);
      }
    }

    const selected = await db
      .select({ id: appointments.id })
      .from(appointments)
      .where(and(eq(appointments.shopId, shopId), noShowWhere()));

    expect(new Set(selected.map((r) => r.id))).toEqual(expected);
    // The table is not trivial: some rows are no-shows and some are not.
    expect(expected.size).toBeGreaterThan(0);
    expect(expected.size).toBeLessThan(STATUSES.length * CASES.length);
  });
});

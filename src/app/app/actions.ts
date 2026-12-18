"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { auth } from "@/lib/auth";
import {
  createShop as createShopRecord,
  getShopByOwnerId,
  getShopBySlug,
} from "@/lib/queries/shops";

const businessTypeSchema = z.enum([
  "beauty",
  "hair",
  "spa-massage",
  "health-clinic",
  "personal-trainer",
  "general-services",
]);

const createShopPayloadSchema = z.object({
  businessType: businessTypeSchema,
  shopName: z.string().trim().min(2, "Shop name must be at least 2 characters"),
  shopSlug: z.string().trim().min(3, "Shop URL slug must be at least 3 characters"),
});

const normalizeSlug = (value: string) => {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/--+/g, "-");
};

/**
 * Shaped so onboarding can show a readable, field-level message (#178).
 *
 * A Server Action that THROWS is replaced by Next.js with a redacted digest
 * error in production, so the specific text ("that URL is taken") never reaches
 * the client — the merchant sees a generic crash screen. Returning the outcome
 * keeps the message, and `field` lets the form flag the offending input.
 */
export type CreateShopResult =
  | { ok: true; shopId: string }
  | { ok: false; error: string; field?: "shopName" | "shopSlug" };

export async function createShop(input: {
  businessType: string;
  shopName: string;
  shopSlug: string;
}): Promise<CreateShopResult> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    redirect("/login");
  }

  const parsed = createShopPayloadSchema.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const path = issue?.path[0];
    const error = issue?.message ?? "Invalid shop setup details";
    return path === "shopName" || path === "shopSlug"
      ? { ok: false, error, field: path }
      : { ok: false, error };
  }

  const normalizedSlug = normalizeSlug(parsed.data.shopSlug);
  if (normalizedSlug.length < 3) {
    return {
      ok: false,
      error: "Shop URL slug must include at least 3 valid characters",
      field: "shopSlug",
    };
  }

  const existingShop = await getShopByOwnerId(session.user.id);
  if (existingShop) {
    return { ok: true, shopId: existingShop.id };
  }

  const slugConflict = await getShopBySlug(normalizedSlug);
  if (slugConflict && slugConflict.ownerUserId !== session.user.id) {
    return {
      ok: false,
      error: "That shop URL is already taken — please choose another.",
      field: "shopSlug",
    };
  }

  const shop = await createShopRecord({
    ownerUserId: session.user.id,
    name: parsed.data.shopName,
    slug: normalizedSlug,
    businessType: parsed.data.businessType,
  });

  return { ok: true, shopId: shop.id };
}

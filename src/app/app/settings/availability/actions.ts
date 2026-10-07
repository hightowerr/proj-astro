"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { type DayHours, validateDayHours } from "@/lib/availability-hours";
import { db } from "@/lib/db";
import { bookingSettings, shopHours } from "@/lib/schema";
import { requireShopAuth } from "@/lib/session";

/**
 * Outcome of a save (UC-1 C2). A rejection is a value the page can show, not a
 * thrown error (AC-4). `fieldErrors` carries one message per invalid day;
 * `error` carries a single settings-level or unexpected message.
 */
export type AvailabilityActionResult =
  | { ok: true }
  | { ok: false; fieldErrors: Record<number, string> }
  | { ok: false; error: string };

const slotMinutesSchema = z.enum(["15", "30", "45", "60", "90", "120"]);
const defaultBufferMinutesSchema = z.union([
  z.literal(0),
  z.literal(5),
  z.literal(10),
]);

const validateTimezone = (timezone: string) => {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: timezone });
    return true;
  } catch {
    return false;
  }
};

export async function updateAvailabilitySettings(
  shopId: string,
  formData: FormData
): Promise<AvailabilityActionResult> {
  const { shop } = await requireShopAuth();

  if (shop.id !== shopId) {
    throw new Error("Unauthorized");
  }

  const timezone = String(formData.get("timezone") ?? "").trim();
  const slotMinutesRaw = String(formData.get("slotMinutes") ?? "");
  const defaultBufferMinutesRaw = Number(formData.get("defaultBufferMinutes") ?? 0);
  const parsedSlotMinutes = slotMinutesSchema.safeParse(slotMinutesRaw);
  const parsedDefaultBufferMinutes = defaultBufferMinutesSchema.safeParse(
    defaultBufferMinutesRaw
  );

  if (!timezone || !validateTimezone(timezone)) {
    return { ok: false, error: "Timezone must be a valid IANA timezone" };
  }
  if (!parsedSlotMinutes.success) {
    return { ok: false, error: "Slot length is invalid" };
  }
  if (!parsedDefaultBufferMinutes.success) {
    return { ok: false, error: "Default buffer time is invalid" };
  }

  const slotMinutes = Number.parseInt(parsedSlotMinutes.data, 10);
  const defaultBufferMinutes = parsedDefaultBufferMinutes.data;

  const days: DayHours[] = [];
  for (let dayOfWeek = 0; dayOfWeek < 7; dayOfWeek += 1) {
    days.push({
      dayOfWeek,
      isClosed: formData.get(`day-${dayOfWeek}-closed`) === "on",
      openTime: String(formData.get(`day-${dayOfWeek}-open`) ?? ""),
      closeTime: String(formData.get(`day-${dayOfWeek}-close`) ?? ""),
    });
  }

  const fieldErrors = validateDayHours(days);
  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, fieldErrors };
  }

  const hoursToInsert = days
    .filter((day) => !day.isClosed)
    .map((day) => ({
      shopId,
      dayOfWeek: day.dayOfWeek,
      openTime: day.openTime,
      closeTime: day.closeTime,
    }));

  await db.transaction(async (tx) => {
    await tx
      .insert(bookingSettings)
      .values({
        shopId,
        timezone,
        slotMinutes,
        defaultBufferMinutes,
      })
      .onConflictDoUpdate({
        target: bookingSettings.shopId,
        set: {
          timezone,
          slotMinutes,
          defaultBufferMinutes,
        },
      });

    await tx.delete(shopHours).where(eq(shopHours.shopId, shopId));
    if (hoursToInsert.length > 0) {
      await tx.insert(shopHours).values(hoursToInsert);
    }
  });

  revalidatePath("/app/settings/availability");
  revalidatePath(`/book/${shop.slug}`);

  return { ok: true };
}

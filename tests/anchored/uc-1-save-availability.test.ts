/* eslint-disable import/order */
// Anchored test for UC-1 (availability save), AC-1 to AC-7. Server action.
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockDeleteWhere,
  mockInsertBookingSettingsValues,
  mockInsertShopHoursValues,
  mockOnConflictDoUpdate,
  mockRevalidatePath,
  mockRequireShopAuth,
  mockTransaction,
  mockTxDelete,
  mockTxInsert,
} = vi.hoisted(() => ({
  mockDeleteWhere: vi.fn(),
  mockInsertBookingSettingsValues: vi.fn(),
  mockInsertShopHoursValues: vi.fn(),
  mockOnConflictDoUpdate: vi.fn(),
  mockRevalidatePath: vi.fn(),
  mockRequireShopAuth: vi.fn(),
  mockTransaction: vi.fn(),
  mockTxDelete: vi.fn(),
  mockTxInsert: vi.fn(),
}));

vi.mock("next/cache", () => ({
  revalidatePath: mockRevalidatePath,
}));

vi.mock("@/lib/db", () => ({
  db: {
    transaction: mockTransaction,
  },
}));

vi.mock("@/lib/session", () => ({
  requireShopAuth: mockRequireShopAuth,
}));

import { CLOSE_BEFORE_OPEN_MESSAGE } from "@/lib/availability-hours";
import { bookingSettings, shopHours } from "@/lib/schema";
import { updateAvailabilitySettings } from "@/app/app/settings/availability/actions";

type DaySpec = { closed?: boolean; openTime?: string; closeTime?: string };

const buildFormData = (days: Record<number, DaySpec> = {}) => {
  const formData = new FormData();
  formData.set("timezone", "UTC");
  formData.set("slotMinutes", "60");
  formData.set("defaultBufferMinutes", "0");
  for (let dayOfWeek = 0; dayOfWeek < 7; dayOfWeek += 1) {
    const day = days[dayOfWeek];
    if (!day) {
      formData.set(`day-${dayOfWeek}-closed`, "on");
      continue;
    }
    if (day.closed) {
      formData.set(`day-${dayOfWeek}-closed`, "on");
    }
    if (day.openTime !== undefined) {
      formData.set(`day-${dayOfWeek}-open`, day.openTime);
    }
    if (day.closeTime !== undefined) {
      formData.set(`day-${dayOfWeek}-close`, day.closeTime);
    }
  }
  return formData;
};

describe("UC-1 save availability (AC-1 to AC-7)", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    mockRequireShopAuth.mockResolvedValue({
      session: { user: { id: "user-1" } },
      shop: { id: "shop-1", slug: "demo-shop" },
      isPastDue: false,
    });

    mockOnConflictDoUpdate.mockResolvedValue(undefined);
    mockInsertBookingSettingsValues.mockReturnValue({
      onConflictDoUpdate: mockOnConflictDoUpdate,
    });
    mockInsertShopHoursValues.mockResolvedValue(undefined);

    mockTxInsert.mockImplementation((table: unknown) => {
      if (table === bookingSettings) {
        return { values: mockInsertBookingSettingsValues };
      }
      if (table === shopHours) {
        return { values: mockInsertShopHoursValues };
      }
      return { values: vi.fn() };
    });

    mockTxDelete.mockReturnValue({ where: mockDeleteWhere });
    mockDeleteWhere.mockResolvedValue(undefined);

    mockTransaction.mockImplementation(
      async (callback: (tx: unknown) => Promise<void>) => {
        await callback({ insert: mockTxInsert, delete: mockTxDelete });
      }
    );
  });

  it("AC-1 rejects a save when an open day closes at or before it opens", async () => {
    const before = await updateAvailabilitySettings(
      "shop-1",
      buildFormData({ 1: { openTime: "17:00", closeTime: "09:00" } })
    );
    expect(before).toEqual({
      ok: false,
      fieldErrors: { 1: CLOSE_BEFORE_OPEN_MESSAGE },
    });

    // An equal time is invalid too (BR-1).
    const equal = await updateAvailabilitySettings(
      "shop-1",
      buildFormData({ 1: { openTime: "09:00", closeTime: "09:00" } })
    );
    expect(equal).toEqual({
      ok: false,
      fieldErrors: { 1: CLOSE_BEFORE_OPEN_MESSAGE },
    });
  });

  it("AC-2 changes no stored settings or hours when it rejects a save", async () => {
    await updateAvailabilitySettings(
      "shop-1",
      buildFormData({ 1: { openTime: "17:00", closeTime: "09:00" } })
    );

    expect(mockTransaction).not.toHaveBeenCalled();
    expect(mockInsertBookingSettingsValues).not.toHaveBeenCalled();
    expect(mockInsertShopHoursValues).not.toHaveBeenCalled();
    expect(mockRevalidatePath).not.toHaveBeenCalled();
  });

  it("AC-3 names every invalid day in a rejection, not only the first", async () => {
    const result = await updateAvailabilitySettings(
      "shop-1",
      buildFormData({
        1: { openTime: "17:00", closeTime: "09:00" },
        3: { openTime: "12:00", closeTime: "12:00" },
        5: { openTime: "08:00", closeTime: "18:00" },
      })
    );

    expect(result).toEqual({
      ok: false,
      fieldErrors: {
        1: CLOSE_BEFORE_OPEN_MESSAGE,
        3: CLOSE_BEFORE_OPEN_MESSAGE,
      },
    });
  });

  it("AC-4 returns a rejection as a result and does not raise an error", async () => {
    await expect(
      updateAvailabilitySettings(
        "shop-1",
        buildFormData({ 1: { openTime: "17:00", closeTime: "09:00" } })
      )
    ).resolves.toEqual({
      ok: false,
      fieldErrors: { 1: CLOSE_BEFORE_OPEN_MESSAGE },
    });
  });

  it("AC-5 accepts a closed day whose hidden close time is before its open time", async () => {
    const result = await updateAvailabilitySettings(
      "shop-1",
      buildFormData({ 1: { closed: true, openTime: "17:00", closeTime: "09:00" } })
    );

    expect(result).toEqual({ ok: true });
    expect(mockTransaction).toHaveBeenCalledTimes(1);
    // A closed day stores no hours.
    expect(mockInsertShopHoursValues).not.toHaveBeenCalled();
  });

  it("AC-6 stores settings and hours together and reports success when every open day is valid", async () => {
    const result = await updateAvailabilitySettings(
      "shop-1",
      buildFormData({
        1: { openTime: "09:00", closeTime: "17:00" },
        2: { openTime: "10:00", closeTime: "16:00" },
      })
    );

    expect(result).toEqual({ ok: true });
    expect(mockTransaction).toHaveBeenCalledTimes(1);
    expect(mockInsertBookingSettingsValues).toHaveBeenCalledWith({
      shopId: "shop-1",
      timezone: "UTC",
      slotMinutes: 60,
      defaultBufferMinutes: 0,
    });
    expect(mockInsertShopHoursValues).toHaveBeenCalledWith([
      { shopId: "shop-1", dayOfWeek: 1, openTime: "09:00", closeTime: "17:00" },
      { shopId: "shop-1", dayOfWeek: 2, openTime: "10:00", closeTime: "16:00" },
    ]);
    expect(mockRevalidatePath).toHaveBeenCalledWith("/app/settings/availability");
    expect(mockRevalidatePath).toHaveBeenCalledWith("/book/demo-shop");
  });

  it("AC-7 refuses a save from a user who does not own the shop", async () => {
    mockRequireShopAuth.mockResolvedValue({
      session: { user: { id: "user-1" } },
      shop: { id: "shop-2", slug: "other-shop" },
      isPastDue: false,
    });

    await expect(
      updateAvailabilitySettings(
        "shop-1",
        buildFormData({ 1: { openTime: "09:00", closeTime: "17:00" } })
      )
    ).rejects.toThrow("Unauthorized");

    expect(mockTransaction).not.toHaveBeenCalled();
  });
});

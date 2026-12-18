/* eslint-disable import/order */
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockGetSession,
  mockGetShopByOwnerId,
  mockGetShopBySlug,
  mockCreateShopRecord,
  mockRedirect,
  mockHeaders,
} = vi.hoisted(() => ({
  mockGetSession: vi.fn(),
  mockGetShopByOwnerId: vi.fn(),
  mockGetShopBySlug: vi.fn(),
  mockCreateShopRecord: vi.fn(),
  mockRedirect: vi.fn(),
  mockHeaders: vi.fn(),
}));

vi.mock("next/headers", () => ({
  headers: mockHeaders,
}));

vi.mock("next/navigation", () => ({
  redirect: mockRedirect,
}));

vi.mock("@/lib/auth", () => ({
  auth: {
    api: {
      getSession: mockGetSession,
    },
  },
}));

vi.mock("@/lib/queries/shops", () => ({
  createShop: mockCreateShopRecord,
  getShopByOwnerId: mockGetShopByOwnerId,
  getShopBySlug: mockGetShopBySlug,
}));

import { createShop } from "./actions";

const validInput = {
  businessType: "hair",
  shopName: "My Hair Salon",
  shopSlug: "my-hair-salon",
};

describe("createShop", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockHeaders.mockResolvedValue(new Headers());
    mockGetSession.mockResolvedValue({ user: { id: "user-1" } });
    mockGetShopByOwnerId.mockResolvedValue(null);
    mockGetShopBySlug.mockResolvedValue(null);
    mockCreateShopRecord.mockResolvedValue({ id: "shop-1" });
  });

  it("creates a shop with valid input", async () => {
    const result = await createShop(validInput);

    expect(result).toEqual({ ok: true, shopId: "shop-1" });
    expect(mockCreateShopRecord).toHaveBeenCalledWith({
      ownerUserId: "user-1",
      name: "My Hair Salon",
      slug: "my-hair-salon",
      businessType: "hair",
    });
  });

  it("redirects to /login when unauthenticated", async () => {
    mockGetSession.mockResolvedValue(null);
    mockRedirect.mockImplementation(() => {
      throw new Error("NEXT_REDIRECT");
    });

    await expect(createShop(validInput)).rejects.toThrow("NEXT_REDIRECT");
    expect(mockRedirect).toHaveBeenCalledWith("/login");
    expect(mockCreateShopRecord).not.toHaveBeenCalled();
  });

  it("returns existing shop if owner already has one", async () => {
    mockGetShopByOwnerId.mockResolvedValue({ id: "existing-shop" });

    const result = await createShop(validInput);

    expect(result).toEqual({ ok: true, shopId: "existing-shop" });
    expect(mockCreateShopRecord).not.toHaveBeenCalled();
  });

  it("returns a slug field error when the URL is taken by another user (#178)", async () => {
    mockGetShopBySlug.mockResolvedValue({
      id: "other-shop",
      ownerUserId: "other-user",
    });

    const result = await createShop(validInput);

    expect(result).toEqual({
      ok: false,
      error: "That shop URL is already taken — please choose another.",
      field: "shopSlug",
    });
    expect(mockCreateShopRecord).not.toHaveBeenCalled();
  });

  it("normalizes slugs with special characters", async () => {
    await createShop({
      ...validInput,
      shopSlug: "  My--Hair!! Salon  ",
    });

    expect(mockCreateShopRecord).toHaveBeenCalledWith(
      expect.objectContaining({ slug: "my-hair-salon" })
    );
  });

  it("returns an error for an invalid business type", async () => {
    const result = await createShop({ ...validInput, businessType: "invalid-type" });

    expect(result.ok).toBe(false);
    expect(mockCreateShopRecord).not.toHaveBeenCalled();
  });

  it("returns a shopName field error when the name is too short", async () => {
    const result = await createShop({ ...validInput, shopName: "A" });

    expect(result).toEqual({
      ok: false,
      error: "Shop name must be at least 2 characters",
      field: "shopName",
    });
  });

  it("returns a shopSlug field error when the slug is too short after normalization", async () => {
    const result = await createShop({ ...validInput, shopSlug: "ab!" });

    expect(result).toEqual({
      ok: false,
      error: "Shop URL slug must include at least 3 valid characters",
      field: "shopSlug",
    });
  });
});

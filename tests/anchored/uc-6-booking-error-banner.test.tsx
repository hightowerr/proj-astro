// @vitest-environment jsdom
// Anchored test for UC-6 (booking error banner), AC-39 to AC-44. GH #84.
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BookingForm } from "@/components/booking/booking-form";

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(),
}));

const DATE = "2026-11-02";
const NEXT_DATE = "2026-11-03";
const SLOT_NOON = "2026-11-02T12:00:00.000Z";
const SLOT_ONE = "2026-11-02T13:00:00.000Z";

const SLOT_REQUIRED_TEXT = "Please select a time slot before confirming.";
const PICK_ANOTHER_TEXT = "Please select a different time slot and try again.";

const availabilityBody = {
  date: DATE,
  timezone: "UTC",
  slotMinutes: 60,
  durationMinutes: 60,
  slots: [
    { startsAt: SLOT_NOON, endsAt: SLOT_ONE },
    { startsAt: SLOT_ONE, endsAt: "2026-11-02T14:00:00.000Z" },
  ],
};

type CreateOutcome = { status: number; body: unknown };

let createOutcome: CreateOutcome;
let fetchMock: ReturnType<typeof vi.fn>;

const jsonResponse = ({ status, body }: CreateOutcome) =>
  Promise.resolve({
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
  } as Response);

beforeEach(() => {
  createOutcome = {
    status: 200,
    body: {
      appointment: {
        id: "apt_1",
        startsAt: SLOT_NOON,
        endsAt: SLOT_ONE,
        bookingUrl: null,
      },
    },
  };

  fetchMock = vi.fn((input: RequestInfo | URL) => {
    const url = String(input);
    if (url.startsWith("/api/availability")) {
      return jsonResponse({ status: 200, body: availabilityBody });
    }
    if (url.startsWith("/api/appointments")) {
      return jsonResponse(createOutcome);
    }
    // /api/diagnostic and anything else the component may touch.
    return jsonResponse({ status: 200, body: {} });
  });

  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const renderForm = () => {
  const utils = render(
    <BookingForm
      shopSlug="trimz"
      shopName="Trimz"
      timezone="UTC"
      slotMinutes={60}
      defaultDate={DATE}
      paymentsEnabled={false}
    />
  );
  const form = utils.container.querySelector("form");
  if (!form) {
    throw new Error("form not found");
  }
  return { ...utils, form };
};

// The slots render only after the availability fetch resolves.
const waitForSlots = () => screen.findByRole("button", { name: "12:00 PM" });

const submit = (form: Element) => fireEvent.submit(form);

describe("UC-6 booking error banner", () => {
  it("AC-39 hides the slot-selection error when the customer selects a slot", async () => {
    const { form } = renderForm();
    const noon = await waitForSlots();

    submit(form);
    expect(await screen.findByText(SLOT_REQUIRED_TEXT)).toBeInTheDocument();

    fireEvent.click(noon);

    await waitFor(() => {
      expect(screen.queryByText(SLOT_REQUIRED_TEXT)).not.toBeInTheDocument();
    });
    // The selection the banner denied is the one the form now holds.
    expect(noon).toHaveAttribute("aria-pressed", "true");
  });

  it("AC-40 shows the slot-selection error when the customer confirms with no slot selected", async () => {
    const { form } = renderForm();
    await waitForSlots();

    expect(screen.queryByText(SLOT_REQUIRED_TEXT)).not.toBeInTheDocument();

    submit(form);

    expect(await screen.findByText(SLOT_REQUIRED_TEXT)).toBeInTheDocument();
    // No booking was attempted.
    expect(
      fetchMock.mock.calls.filter(([input]) =>
        String(input).startsWith("/api/appointments")
      )
    ).toHaveLength(0);
  });

  it("AC-41 shows no slot guidance beneath an error that is not about slots", async () => {
    createOutcome = { status: 500, body: { error: "Failed to create booking" } };
    const { form } = renderForm();
    const noon = await waitForSlots();

    fireEvent.click(noon);
    submit(form);

    expect(await screen.findByText("Failed to create booking")).toBeInTheDocument();
    expect(screen.queryByText(PICK_ANOTHER_TEXT)).not.toBeInTheDocument();
    expect(screen.queryByText(SLOT_REQUIRED_TEXT)).not.toBeInTheDocument();
  });

  it("AC-42 shows the pick-another guidance when a slot is already taken", async () => {
    createOutcome = {
      status: 409,
      body: { error: "That slot was just taken. Please pick another." },
    };
    const { form } = renderForm();
    const noon = await waitForSlots();

    fireEvent.click(noon);
    submit(form);

    expect(
      await screen.findByText("That slot was just taken. Please pick another.")
    ).toBeInTheDocument();
    expect(screen.getByText(PICK_ANOTHER_TEXT)).toBeInTheDocument();
    // The conflict clears the selection, so the derived slot-required message
    // must not displace the conflict the customer needs to read.
    expect(screen.queryByText(SLOT_REQUIRED_TEXT)).not.toBeInTheDocument();
  });

  it("AC-43 clears a stored error when the customer changes the date", async () => {
    createOutcome = { status: 500, body: { error: "Failed to create booking" } };
    const { form } = renderForm();
    const noon = await waitForSlots();

    fireEvent.click(noon);
    submit(form);
    expect(await screen.findByText("Failed to create booking")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Date"), {
      target: { value: NEXT_DATE },
    });

    await waitFor(() => {
      expect(screen.queryByText("Failed to create booking")).not.toBeInTheDocument();
    });
  });

  it("AC-44 submits the booking when the customer confirms with a slot selected", async () => {
    const { form } = renderForm();
    const noon = await waitForSlots();

    fireEvent.click(noon);
    submit(form);

    await waitFor(() => {
      expect(
        fetchMock.mock.calls.filter(([input]) =>
          String(input).startsWith("/api/appointments")
        )
      ).toHaveLength(1);
    });

    const call = fetchMock.mock.calls.find(([input]) =>
      String(input).startsWith("/api/appointments")
    );
    const body = JSON.parse(String((call?.[1] as RequestInit).body)) as {
      startsAt: string;
    };
    expect(body.startsAt).toBe(SLOT_NOON);
    expect(screen.queryByText(SLOT_REQUIRED_TEXT)).not.toBeInTheDocument();
  });

  it("AC-45 hides the slot-selection error when the customer changes the date", async () => {
    const { form } = renderForm();
    await waitForSlots();

    // No slot is selected, so the message is derived rather than stored. A date
    // change must clear it too (BR-4), not only a stored error.
    submit(form);
    expect(await screen.findByText(SLOT_REQUIRED_TEXT)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Date"), {
      target: { value: NEXT_DATE },
    });

    await waitFor(() => {
      expect(screen.queryByText(SLOT_REQUIRED_TEXT)).not.toBeInTheDocument();
    });
  });

  it("AC-46 reports no error on the form the customer reaches by booking again", async () => {
    const { form } = renderForm();
    const noon = await waitForSlots();

    // Latch the attempt on an empty confirmation, then book successfully.
    submit(form);
    expect(await screen.findByText(SLOT_REQUIRED_TEXT)).toBeInTheDocument();

    fireEvent.click(noon);
    submit(form);
    const bookAgain = await screen.findByRole("button", { name: "Book again" });

    fireEvent.click(bookAgain);

    await waitForSlots();
    expect(screen.queryByText(SLOT_REQUIRED_TEXT)).not.toBeInTheDocument();
  });
});

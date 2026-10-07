// @vitest-environment jsdom
// Anchored test for UC-1 (availability save feedback), AC-8 to AC-11. Form outcome.
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { AvailabilityActionResult } from "@/app/app/settings/availability/actions";
import { AvailabilitySettingsForm } from "@/components/settings/availability-settings-form";

afterEach(cleanup);

const DAY_LABELS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

const initial = {
  timezone: "UTC",
  slotMinutes: 60 as const,
  defaultBufferMinutes: 0 as const,
  days: DAY_LABELS.map((label, dayOfWeek) => ({
    dayOfWeek,
    label,
    isClosed: false,
    openTime: "09:00",
    closeTime: "17:00",
  })),
};

const renderForm = (
  action: (formData: FormData) => Promise<AvailabilityActionResult>
) => {
  const utils = render(
    <AvailabilitySettingsForm action={action} initial={initial} />
  );
  const form = utils.container.querySelector("form");
  if (!form) {
    throw new Error("form not found");
  }
  return { ...utils, form };
};

describe("UC-1 availability form outcome (AC-8 to AC-11)", () => {
  it("AC-8 shows 'Saved' beside the Save button after a successful save", async () => {
    const action = vi.fn().mockResolvedValue({ ok: true });
    const { form } = renderForm(action);

    fireEvent.submit(form);

    const status = await screen.findByRole("status");
    expect(status).toHaveTextContent("Saved");
  });

  it("AC-9 hides 'Saved' after editing any value", async () => {
    const action = vi.fn().mockResolvedValue({ ok: true });
    const { form } = renderForm(action);

    fireEvent.submit(form);
    expect(await screen.findByRole("status")).toHaveTextContent("Saved");

    fireEvent.change(screen.getByLabelText("Timezone"), {
      target: { value: "Europe/London" },
    });

    await waitFor(() => {
      expect(screen.queryByRole("status")).not.toBeInTheDocument();
    });
  });

  it("AC-10 shows the server's error on each named day after a rejection, input kept", async () => {
    const action = vi.fn().mockResolvedValue({
      ok: false,
      fieldErrors: { 1: "Close time must be after open time" },
    } satisfies AvailabilityActionResult);
    const { container, form } = renderForm(action);

    fireEvent.submit(form);

    const error = await screen.findByText("Close time must be after open time");
    expect(error).toHaveAttribute("id", "day-1-error");

    // No top-level failure message for a field rejection (AC-10, not AC-11).
    expect(
      screen.queryByText("Could not save. Try again.")
    ).not.toBeInTheDocument();

    const openInput = container.querySelector<HTMLInputElement>("#day-1-open");
    const closeInput = container.querySelector<HTMLInputElement>("#day-1-close");
    expect(openInput).toHaveValue("09:00");
    expect(closeInput).toHaveValue("17:00");
    expect(openInput).toHaveAttribute("aria-invalid", "true");
    expect(openInput).toHaveAttribute("aria-describedby", "day-1-error");
    expect(closeInput).toHaveAttribute("aria-describedby", "day-1-error");
  });

  it("AC-11 shows 'Could not save. Try again.' after an unexpected failure, input kept", async () => {
    const action = vi.fn().mockRejectedValue(new Error("boom"));
    const { container, form } = renderForm(action);

    fireEvent.submit(form);

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Could not save. Try again.");

    // Input is kept.
    expect(container.querySelector<HTMLInputElement>("#day-1-open")).toHaveValue(
      "09:00"
    );
  });
});

describe("UC-1 availability form live check (AC-12 to AC-15)", () => {
  const neverCalled = () => vi.fn().mockResolvedValue({ ok: true });

  it("AC-12 shows an error as soon as a day's close is at or before its open", async () => {
    const { container } = renderForm(neverCalled());

    const closeInput = container.querySelector<HTMLInputElement>("#day-1-close")!;
    fireEvent.change(closeInput, { target: { value: "08:00" } });

    const error = await screen.findByText("Close time must be after open time");
    expect(error).toHaveAttribute("id", "day-1-error");
    expect(closeInput).toHaveAttribute("aria-invalid", "true");
  });

  it("AC-13 shows no error on a closed day, whatever its hidden hours", async () => {
    const { container } = renderForm(neverCalled());

    const closeInput = container.querySelector<HTMLInputElement>("#day-1-close")!;
    fireEvent.change(closeInput, { target: { value: "08:00" } });
    expect(
      await screen.findByText("Close time must be after open time")
    ).toBeInTheDocument();

    // Tick Closed for that day.
    fireEvent.click(container.querySelector<HTMLInputElement>("#day-1-closed")!);

    await waitFor(() => {
      expect(
        screen.queryByText("Close time must be after open time")
      ).not.toBeInTheDocument();
    });
  });

  it("AC-14 changes a day's summary as the user types its hours", async () => {
    const { container } = renderForm(neverCalled());

    expect(screen.getAllByText("8 hours open").length).toBeGreaterThan(0);

    fireEvent.change(
      container.querySelector<HTMLInputElement>("#day-1-close")!,
      { target: { value: "12:00" } }
    );

    expect(await screen.findByText("3 hours open")).toBeInTheDocument();
  });

  it("AC-15 sends nothing and focuses the first invalid day on save", async () => {
    const action = neverCalled();
    const { container, form } = renderForm(action);

    const closeInput = container.querySelector<HTMLInputElement>("#day-1-close")!;
    fireEvent.change(closeInput, { target: { value: "08:00" } });

    fireEvent.submit(form);

    expect(action).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(closeInput);
  });
});

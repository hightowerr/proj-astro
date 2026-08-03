"use client";

import { useId, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { MAX_SERVICE_DURATION_MINUTES } from "./constants";
import type { ShopContext, ServiceEditorValues, ServiceField } from "./types";

type ServiceEditorFormProps = {
  advancedOptionsKey: string;
  mode: "edit" | "create";
  draft: ServiceEditorValues;
  shopContext: ShopContext;
  fieldErrors?: Partial<Record<ServiceField, string>>;
  formError?: string | null;
  onFieldChange: <K extends ServiceField>(field: K, value: ServiceEditorValues[K]) => void;
  onSave: () => void;
  onCancel: () => void;
  postCreateShareLink?: string | null;
  savePending?: boolean;
  saveSuccess?: boolean;
  saveSuccessLabel?: string;
  hasCalendarConnection: boolean;
};

type ToggleFieldProps = {
  checked: boolean;
  description: string;
  label: string;
  name: "isActive" | "isHidden" | "isVirtual";
  disabled?: boolean;
  onChange: (checked: boolean) => void;
};

const BUFFER_OPTIONS = [
  { value: 0, label: "None" },
  { value: 5, label: "5m" },
  { value: 10, label: "10m" },
  { value: null, label: "Default" },
] as const;

// Shared label style — tiny uppercase caps with generous tracking per Stitch reference.
const labelClassName =
  "block text-[10px] font-extrabold uppercase tracking-[0.2em] ml-1 opacity-50";

// Shared input/select chrome — flat surface, no border, rounded-xl, generous padding.
const surfaceFieldClassName = cn(
  "w-full bg-al-surface-low dark:bg-slate-800/50 border-none rounded-xl px-5 py-4 text-foreground outline-none transition-colors shadow-none",
  "placeholder:text-on-surface-variant/30",
  "focus:bg-muted dark:focus:bg-slate-800 focus:ring-1 focus:ring-primary/20",
);

function getFieldClassName(hasError: boolean) {
  return cn(surfaceFieldClassName, hasError && "ring-1 ring-error/30 bg-error-container/20");
}

function ToggleField({ checked, description, disabled, label, name, onChange }: ToggleFieldProps) {
  return (
    <label className={cn("flex items-start gap-4 group", disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer")}>
      <div className="relative inline-flex items-center cursor-pointer pt-0.5">
        <input
          className="sr-only peer"
          type="checkbox"
          name={name}
          checked={checked}
          disabled={disabled}
          onChange={(event) => onChange(event.target.checked)}
        />
        <div className="w-12 h-6.5 bg-muted dark:bg-slate-700 rounded-full peer peer-checked:after:translate-x-5.5 peer-checked:after:border-white after:content-[''] after:absolute after:top-[3px] after:left-[3px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-transform peer-checked:bg-primary transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-primary peer-focus-visible:ring-offset-2"></div>
      </div>
      <span className="flex flex-col gap-1">
        <span
          className={cn(
            "text-[11px] font-extrabold uppercase tracking-widest transition-colors",
            checked ? "text-primary opacity-100" : "text-on-surface-variant opacity-50"
          )}
        >
          {label}
        </span>
        <span className="max-w-sm text-sm leading-5 text-on-surface-variant/70">
          {description}
        </span>
      </span>
    </label>
  );
}

function hasAdvancedFieldErrors(fieldErrors: Partial<Record<ServiceField, string>>) {
  return Boolean(fieldErrors.bufferMinutes || fieldErrors.isVirtual || fieldErrors.isActive || fieldErrors.isHidden);
}

type AdvancedOptionsSectionProps = {
  draft: ServiceEditorValues;
  fieldErrors: Partial<Record<ServiceField, string>>;
  hasCalendarConnection: boolean;
  onFieldChange: <K extends ServiceField>(field: K, value: ServiceEditorValues[K]) => void;
  prefersReducedMotion: boolean;
};

function AdvancedOptionsSection({
  draft,
  fieldErrors,
  hasCalendarConnection,
  onFieldChange,
  prefersReducedMotion,
}: AdvancedOptionsSectionProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const panelId = useId();
  const showAdvanced = isExpanded || hasAdvancedFieldErrors(fieldErrors);

  return (
    <div className="space-y-5">
      <button
        type="button"
        aria-controls={panelId}
        aria-expanded={showAdvanced}
        onClick={() => setIsExpanded((current) => !current)}
        className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.2em] text-al-primary transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
      >
        <span>More options</span>
        <span
          aria-hidden="true"
          className={cn(
            "material-symbols-outlined text-base transition-transform duration-200",
            showAdvanced && "rotate-90",
          )}
        >
          chevron_right
        </span>
      </button>

      <AnimatePresence initial={false}>
        {showAdvanced ? (
          <motion.div
            id={panelId}
            initial={{ opacity: 0, height: 0, y: -8 }}
            animate={{ opacity: 1, height: "auto", y: 0 }}
            exit={{ opacity: 0, height: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="space-y-8 rounded-[2rem] border border-on-surface-variant/10 bg-white/50 p-6 md:p-8">
              <div className="space-y-4">
                <span id="buffer-group-label" className={labelClassName}>
                  Operational Buffer
                </span>
                <div
                  className="flex flex-wrap gap-3"
                  role="group"
                  aria-labelledby="buffer-group-label"
                >
                  {BUFFER_OPTIONS.map((option) => {
                    const key = option.value === null ? "default" : String(option.value);
                    const isSelected =
                      (draft.bufferMinutes === null && option.value === null) ||
                      draft.bufferMinutes === option.value;
                    return (
                      <motion.button
                        key={key}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => onFieldChange("bufferMinutes", option.value)}
                        className={cn(
                          "px-6 py-2.5 text-[11px] font-extrabold uppercase tracking-widest rounded-full transition-colors border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
                          isSelected
                            ? "bg-primary text-on-primary border-primary shadow-lg shadow-primary/20"
                            : "bg-transparent border-on-surface-variant/10 text-on-surface-variant hover:border-on-surface-variant/30 hover:bg-al-surface-low",
                        )}
                        {...(!prefersReducedMotion && { whileTap: { scale: 0.94 } })}
                        transition={{ type: "spring", stiffness: 500, damping: 30 }}
                      >
                        {option.label}
                      </motion.button>
                    );
                  })}
                </div>
                {fieldErrors.bufferMinutes ? (
                  <p className="text-[10px] font-extrabold uppercase tracking-widest pl-1 text-error">
                    {fieldErrors.bufferMinutes}
                  </p>
                ) : null}
              </div>

              <div className="flex flex-col gap-6">
                <div className="space-y-2">
                  <ToggleField
                    checked={draft.isVirtual}
                    description="Appointment via Google Meet instead of in-person."
                    disabled={!hasCalendarConnection}
                    label="Virtual service"
                    name="isVirtual"
                    onChange={(value) => onFieldChange("isVirtual", value)}
                  />
                  {draft.isVirtual && hasCalendarConnection ? (
                    <p className="flex items-center gap-2 pl-16 text-sm text-on-surface-variant/70">
                      <span
                        aria-hidden="true"
                        className="material-symbols-outlined text-[16px] text-primary"
                      >
                        videocam
                      </span>
                      A Meet link is generated per booking and sent with the confirmation.
                    </p>
                  ) : null}
                  {!hasCalendarConnection ? (
                    <div className="space-y-2 pl-16">
                      <p className="flex items-center gap-2 text-sm text-on-surface-variant/70">
                        <span
                          aria-hidden="true"
                          className="material-symbols-outlined text-[16px] text-on-surface-variant/50"
                        >
                          link_off
                        </span>
                        <a
                          href="/app/settings/calendar"
                          className="underline underline-offset-2 transition-opacity hover:opacity-70"
                        >
                          Connect Google Calendar to offer virtual services.
                        </a>
                      </p>
                      {draft.isVirtual ? (
                        <p className="flex items-center gap-2 text-sm" style={{ color: "var(--al-status-caution)" }}>
                          <span
                            aria-hidden="true"
                            className="material-symbols-outlined text-[16px]"
                          >
                            warning
                          </span>
                          This service stays virtual but is hidden from your booking page until Calendar is reconnected.
                        </p>
                      ) : null}
                    </div>
                  ) : null}
                  {fieldErrors.isVirtual ? (
                    <p className="text-[10px] font-extrabold uppercase tracking-widest pl-16 text-error">
                      {fieldErrors.isVirtual}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-2">
                  <ToggleField
                    checked={!draft.isHidden}
                    description="Hidden services won't appear on your booking page, but customers with a direct link can still book."
                    label="Visible on booking page"
                    name="isHidden"
                    onChange={(value) => onFieldChange("isHidden", !value)}
                  />
                  {fieldErrors.isHidden ? (
                    <p className="text-[10px] font-extrabold uppercase tracking-widest pl-16 text-error">
                      {fieldErrors.isHidden}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-2">
                  <ToggleField
                    checked={draft.isActive}
                    description="Turn this off to pause bookings everywhere, including direct links."
                    label="Available for booking"
                    name="isActive"
                    onChange={(value) => onFieldChange("isActive", value)}
                  />
                  {fieldErrors.isActive ? (
                    <p className="text-[10px] font-extrabold uppercase tracking-widest pl-16 text-error">
                      {fieldErrors.isActive}
                    </p>
                  ) : null}
                </div>
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

type PostCreateSharePromptProps = {
  link: string;
};

function PostCreateSharePrompt({ link }: PostCreateSharePromptProps) {
  const [copyState, setCopyState] = useState<"idle" | "copied" | "error">("idle");

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopyState("copied");
      window.setTimeout(() => {
        setCopyState((current) => (current === "copied" ? "idle" : current));
      }, 1600);
    } catch {
      setCopyState("error");
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.2 }}
      className="rounded-[1.75rem] border border-primary/10 bg-white/80 px-5 py-5 shadow-[0px_16px_32px_rgba(26,28,27,0.04)]"
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="space-y-1">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-success">
            Service created
          </p>
          <p className="text-sm text-on-surface-variant">
            Service created — share your booking link to start taking bookings.
          </p>
        </div>

        <div className="flex flex-col items-start gap-2 md:items-end">
          <button
            type="button"
            onClick={() => void handleCopyLink()}
            className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-primary underline underline-offset-4 transition-opacity hover:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
          >
            {copyState === "copied" ? "Copied to clipboard" : "Copy booking link"}
          </button>
          {copyState === "error" ? (
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-error">
              Copy failed
            </span>
          ) : null}
        </div>
      </div>
    </motion.div>
  );
}

export function ServiceEditorForm({
  advancedOptionsKey,
  mode,
  draft,
  shopContext,
  fieldErrors = {},
  formError = null,
  onFieldChange,
  onSave,
  onCancel,
  postCreateShareLink = null,
  savePending = false,
  saveSuccess = false,
  saveSuccessLabel = "Refined",
  hasCalendarConnection,
}: ServiceEditorFormProps) {
  const prefersReducedMotion = useReducedMotion();

  const showGridHint =
    draft.durationMinutes > 0 &&
    shopContext.slotMinutes > 0 &&
    draft.durationMinutes >= shopContext.slotMinutes * 4;

  const normalizedDepositValue =
    draft.depositAmountCents === null ? "" : (draft.depositAmountCents / 100).toFixed(2);
  const [isDepositFocused, setIsDepositFocused] = useState(false);
  const [depositInputValue, setDepositInputValue] = useState(normalizedDepositValue);

  return (
    <form
      className="space-y-8"
      onSubmit={(event) => {
        event.preventDefault();
        void onSave();
      }}
    >
      <AnimatePresence mode="wait">
        {formError ? (
          <motion.div
            key="form-error"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="rounded-2xl p-5 text-sm font-semibold bg-al-error-container text-al-on-error-container"
          >
            <div className="flex items-center gap-3">
              <span aria-hidden="true" className="material-symbols-outlined">error</span>
              {formError}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <div className="space-y-3">
        <label className={labelClassName} htmlFor="service-name">
          {mode === "create" ? "New Service Label" : "Service Identification"}
        </label>
        <Input
          aria-invalid={fieldErrors.name ? true : undefined}
          autoComplete="off"
          className={getFieldClassName(Boolean(fieldErrors.name))}
          id="service-name"
          onChange={(event) => onFieldChange("name", event.target.value)}
          placeholder="e.g. Bespoke Tailoring"
          value={draft.name}
        />
        {fieldErrors.name ? (
          <p className="text-[10px] font-extrabold uppercase tracking-widest pl-1 text-error">
            {fieldErrors.name}
          </p>
        ) : null}
      </div>

      <div className="grid grid-cols-2 gap-6">
        <div className="space-y-3">
          <label className={labelClassName} htmlFor="service-duration">
            Time Commitment
          </label>
          <div className="relative flex items-center">
            <input
              type="number"
              className={cn(
                getFieldClassName(Boolean(fieldErrors.durationMinutes)),
                "[appearance:textfield] [&::-webkit-inner-spin-button]:hidden [&::-webkit-outer-spin-button]:hidden pr-24",
              )}
              id="service-duration"
              min={5}
              max={MAX_SERVICE_DURATION_MINUTES}
              step={5}
              aria-label="Time Commitment"
              onChange={(event) => {
                const parsed = Number(event.target.value);
                if (Number.isFinite(parsed)) {
                  onFieldChange("durationMinutes", parsed);
                }
              }}
              value={draft.durationMinutes}
            />
            <span className="absolute right-14 text-sm text-al-on-surface-variant/50 pointer-events-none select-none">
              min
            </span>
            <div className="absolute right-2 flex flex-col gap-0.5">
              <button
                type="button"
                aria-label="Increase"
                className="flex items-center justify-center w-6 h-5 rounded bg-al-surface-high hover:bg-al-surface-highest transition-colors"
                onClick={() => {
                  const next = Math.min(draft.durationMinutes + 5, MAX_SERVICE_DURATION_MINUTES);
                  onFieldChange("durationMinutes", next);
                }}
              >
                <span className="material-symbols-outlined text-sm" aria-hidden="true">keyboard_arrow_up</span>
              </button>
              <button
                type="button"
                aria-label="Decrease"
                className="flex items-center justify-center w-6 h-5 rounded bg-al-surface-high hover:bg-al-surface-highest transition-colors"
                onClick={() => {
                  const next = Math.max(draft.durationMinutes - 5, 5);
                  onFieldChange("durationMinutes", next);
                }}
              >
                <span className="material-symbols-outlined text-sm" aria-hidden="true">keyboard_arrow_down</span>
              </button>
            </div>
          </div>
          {fieldErrors.durationMinutes ? (
            <p className="text-[10px] font-extrabold uppercase tracking-widest pl-1 text-error">
              {fieldErrors.durationMinutes}
            </p>
          ) : null}
          <p className="text-[10px] font-extrabold uppercase tracking-widest pl-1 text-al-on-surface-variant/70">
            In 5-minute steps, up to {MAX_SERVICE_DURATION_MINUTES / 60} hours ({MAX_SERVICE_DURATION_MINUTES} min).
          </p>
          {showGridHint ? (
            <p className="text-xs pl-1" style={{ color: "var(--al-on-surface-variant)", opacity: 0.7 }}>
              Your calendar grid is set to {shopContext.slotMinutes}-minute slots.
              For longer services, consider adjusting your slot length in{" "}
              <a href="/app/settings/availability" className="underline">
                Availability settings
              </a>.
            </p>
          ) : null}
        </div>

        <div className="space-y-3">
          <label className={labelClassName} htmlFor="service-deposit">
            Deposit override ($)
          </label>
          <Input
            aria-invalid={fieldErrors.depositAmountCents ? true : undefined}
            autoComplete="off"
            className={getFieldClassName(Boolean(fieldErrors.depositAmountCents))}
            id="service-deposit"
            inputMode="decimal"
            onFocus={() => {
              setIsDepositFocused(true);
              setDepositInputValue(normalizedDepositValue);
            }}
            onChange={(event) => {
              const rawValue = event.target.value;
              const value = rawValue.trim();

              setDepositInputValue(rawValue);

              if (value === "") {
                onFieldChange("depositAmountCents", null);
                return;
              }

              const dollars = Number(value);
              if (!Number.isFinite(dollars)) {
                return;
              }

              onFieldChange("depositAmountCents", Math.round(dollars * 100));
            }}
            onBlur={() => {
              setIsDepositFocused(false);
              setDepositInputValue(normalizedDepositValue);
            }}
            placeholder={
              shopContext.defaultDepositCents === null
                ? "0.00"
                : `${(shopContext.defaultDepositCents / 100).toFixed(2)}`
            }
            min="0.01"
            step="0.01"
            type="number"
            value={isDepositFocused ? depositInputValue : normalizedDepositValue}
          />
          {fieldErrors.depositAmountCents ? (
            <p className="text-[10px] font-extrabold uppercase tracking-widest pl-1 text-error">
              {fieldErrors.depositAmountCents}
            </p>
          ) : null}
        </div>
      </div>

      <div className="space-y-3">
        <label className={labelClassName} htmlFor="service-description">
          Experience Narrative
        </label>
        <Textarea
          aria-invalid={fieldErrors.description ? true : undefined}
          autoComplete="off"
          className={cn(getFieldClassName(Boolean(fieldErrors.description)), "resize-y min-h-[100px]")}
          id="service-description"
          onChange={(event) => onFieldChange("description", event.target.value)}
          placeholder="Describe the artisanal journey..."
          rows={3}
          value={draft.description}
        />
        {fieldErrors.description ? (
          <p className="text-[10px] font-extrabold uppercase tracking-widest pl-1 text-error">
            {fieldErrors.description}
          </p>
        ) : null}
      </div>

      {/*
        Footer region — uses negative margins to bleed to the card edge and is painted with a tonal
        surface + top border to match the Stitch reference footer bar.
      */}
      <div
        className="-mx-10 md:-mx-12 -mb-10 md:-mb-12 mt-12 p-10 md:p-12 border-t border-on-surface-variant/5 bg-al-surface-low"
      >
        <div className="flex flex-col gap-10">
          <AnimatePresence initial={false}>
            {postCreateShareLink ? (
              <PostCreateSharePrompt
                key={postCreateShareLink}
                link={postCreateShareLink}
              />
            ) : null}
          </AnimatePresence>

          <AdvancedOptionsSection
            key={advancedOptionsKey}
            draft={draft}
            fieldErrors={fieldErrors}
            hasCalendarConnection={hasCalendarConnection}
            onFieldChange={onFieldChange}
            prefersReducedMotion={prefersReducedMotion ?? false}
          />

          <div className="flex flex-col md:flex-row items-center justify-end gap-8">
            <AnimatePresence>
              {saveSuccess ? (
                <motion.span
                  key="saved"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-widest text-success"
                >
                  <span
                    aria-hidden="true"
                    className="material-symbols-outlined text-base"
                  >
                    done_all
                  </span>
                  {saveSuccessLabel}
                </motion.span>
              ) : null}
            </AnimatePresence>
            <button
              type="button"
              onClick={onCancel}
              className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-on-surface-variant opacity-40 hover:opacity-100 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
            >
              Reset
            </button>
            <motion.button
              type="submit"
              disabled={savePending}
              className="flex-1 md:flex-none px-12 py-5 bg-primary text-on-primary rounded-[2rem] text-[11px] font-extrabold uppercase tracking-[0.2em] shadow-[0px_20px_40px_rgba(0,30,64,0.25)] transition-[opacity,transform] disabled:opacity-40 disabled:cursor-not-allowed motion-safe:hover:scale-[1.02] motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
              transition={{ type: "spring", stiffness: 400, damping: 25 }}
            >
              {savePending ? (
                <div className="flex items-center gap-3">
                  <Spinner className="text-on-primary" size="sm" />
                  <span>Committing...</span>
                </div>
              ) : (
                <span>Save Changes</span>
              )}
            </motion.button>
          </div>
        </div>
      </div>
    </form>
  );
}

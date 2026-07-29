"use client";

import { motion, useReducedMotion } from "framer-motion";
import { PhoneMockup } from "@/components/landing/phone-mockup";

type ConfirmationLine = {
  label: string;
  value: string;
  isPrimary?: boolean;
  mono?: boolean;
};

const CONFIRMATION_LINES: ConfirmationLine[] = [
  { label: "Client", value: "Sarah M." },
  { label: "Service", value: "Balayage refresh" },
  { label: "Date", value: "Fri 14 Mar, 2:00 pm", mono: true },
  { label: "Deposit paid", value: "\u00a315.00", isPrimary: true, mono: true },
];

const AUTOMATION_STEPS = [
  "SMS confirmation delivered",
  "24-hour reminder scheduled",
  "Google Calendar synced",
] as const;

const NEXT_ACTIONS = ["Manage booking", "Add note"] as const;

export default function CtaSection() {
  const reducedMotion = useReducedMotion();

  return (
    <section id="cta" aria-label="Get started" className="relative overflow-hidden py-24" style={{ background: "var(--al-surface)" }}>
      <div className="pointer-events-none absolute -top-32 -left-32 h-96 w-96 rounded-full bg-primary/10 blur-3xl" />
      <div className="pointer-events-none absolute -right-32 -bottom-32 h-96 w-96 rounded-full bg-primary/10 blur-3xl" />

      <div className="relative z-10 mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8">
        <span className="text-[11px] font-[800] tracking-[.2em] uppercase" style={{ color: "var(--al-on-surface-variant)", opacity: 0.55 }}>
          Get started today
        </span>

        <h2 className="mt-4 mb-4 text-[44px] font-[800] leading-[1.1] tracking-[-0.02em]" style={{ color: "var(--al-on-surface)" }}>
          Your calendar deserves
          <br />
          to stay full
        </h2>

        <p className="mx-auto mb-8 max-w-xl text-[18px]" style={{ color: "var(--al-on-surface-variant)" }}>
          Protect your revenue with deposit collection, client scoring, and automated slot recovery.
        </p>

        <div className="flex flex-col justify-center gap-4 sm:flex-row">
          <motion.a
            href="/register"
            whileHover={reducedMotion ? {} : { scale: 1.02 }}
            transition={{ duration: 0.15 }}
            className="cursor-pointer rounded-xl bg-gradient-to-br from-[#001e40] to-[#003366] px-8 py-3 text-[14px] font-[800] text-white shadow-[0_14px_28px_rgba(0,30,64,0.2)] transition-colors duration-200 hover:opacity-[0.92] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--al-surface)]"
          >
            Start Free Trial
          </motion.a>
          <motion.button
            type="button"
            whileHover={reducedMotion ? {} : { scale: 1.02 }}
            transition={{ duration: 0.15 }}
            onClick={() =>
              document.getElementById("how-it-works")?.scrollIntoView({ behavior: "smooth" })
            }
            className="cursor-pointer rounded-xl border border-[var(--al-outline-variant)] px-8 py-3 text-[14px] font-[800] text-[var(--al-on-surface)] transition-colors duration-200 hover:bg-[var(--al-surface-container)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--al-surface)]"
          >
            See How It Works
          </motion.button>
        </div>

        <div className="mt-16 flex justify-center animate-float motion-reduce:animate-none">
          <PhoneMockup className="scale-75">
            <div className="flex h-full flex-col p-4" style={{ background: "var(--al-surface-container-low)", color: "var(--al-on-surface)" }}>
              <div className="rounded-2xl border p-3 text-center shadow-sm" style={{ borderColor: "var(--al-success)", background: "var(--al-surface-container-lowest)" }}>
                <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full" style={{ background: "var(--al-success-container)" }}>
                  <span className="material-symbols-outlined" style={{ fontSize: "28px", color: "var(--al-success)" }} aria-hidden="true">check_circle</span>
                </div>
                <p className="text-sm font-semibold" style={{ color: "var(--al-on-surface)" }}>Booking Confirmed!</p>
                <p className="mt-0.5 text-[11px] font-mono" style={{ color: "var(--al-on-surface-variant)", fontVariantNumeric: "tabular-nums" }}>Ref #SU-2194 &middot; Sent at 9:42 AM</p>
              </div>

              <div className="mt-3 rounded-xl border p-3" style={{ borderColor: "var(--al-outline-variant)", background: "var(--al-surface-container-lowest)" }}>
                <p className="mb-2 text-[10px] font-semibold tracking-wide uppercase" style={{ color: "var(--al-on-surface-variant)" }}>
                  Appointment details
                </p>
                <div className="space-y-2">
                  {CONFIRMATION_LINES.map((line) => (
                    <div key={line.label} className="flex justify-between text-xs">
                      <span style={{ color: "var(--al-on-surface-variant)" }}>{line.label}</span>
                      <span className={`${line.isPrimary ? "font-semibold text-primary" : ""}${line.mono ? " font-mono" : ""}`} style={{ ...(line.isPrimary ? {} : { color: "var(--al-on-surface)" }), ...(line.mono ? { fontVariantNumeric: "tabular-nums" } : {}) }}>
                        {line.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-3 rounded-xl border p-3" style={{ borderColor: "var(--al-outline-variant)", background: "var(--al-surface-container-lowest)" }}>
                <p className="mb-2 text-[10px] font-semibold tracking-wide uppercase" style={{ color: "var(--al-on-surface-variant)" }}>
                  Automated actions
                </p>
                <div className="space-y-1.5">
                  {AUTOMATION_STEPS.map((step) => (
                    <div key={step} className="flex items-center gap-2 text-[11px]" style={{ color: "var(--al-on-surface-variant)" }}>
                      <div className="flex h-4 w-4 items-center justify-center rounded-full" style={{ background: "var(--al-success-container)" }}>
                        <span className="material-symbols-outlined" style={{ fontSize: "12px", color: "var(--al-success)" }} aria-hidden="true">check</span>
                      </div>
                      <span>{step}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {NEXT_ACTIONS.map((action) => (
                  <span
                    key={action}
                    className="rounded-full border px-2.5 py-1 text-[10px] font-medium"
                    style={{ borderColor: "var(--al-outline-variant)", background: "var(--al-surface-container-lowest)", color: "var(--al-on-surface-variant)" }}
                  >
                    {action}
                  </span>
                ))}
              </div>

              <div className="mt-auto pt-3">
                <div className="rounded-full px-3 py-1.5 text-center text-xs font-medium" style={{ background: "var(--al-success-container)", color: "var(--al-success)" }}>
                  Zero manual follow-up needed
                </div>
              </div>
            </div>
          </PhoneMockup>
        </div>
      </div>
    </section>
  );
}

"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { PhoneMockup } from "@/components/landing/phone-mockup";
import type { PanInfo } from "framer-motion";

type SlideScreen = "NoShowScreen" | "SlotRecoveryScreen" | "CalendarScreen";

type Slide = {
  label: string;
  title: string;
  description: string;
  bullets: string[];
  phoneScreen: SlideScreen;
};

const SLIDES: Slide[] = [
  {
    label: "No-Show Protection",
    title: "Stop no-shows before they cost you",
    description:
      "ShowUp flags high-risk clients automatically based on their booking history. Deposits are collected upfront so a no-show never means lost revenue.",
    bullets: [
      "New clients start Neutral until they build history",
      "Deposit held on cancellation after cutoff",
      "Risk tier assigned from 90-day history",
    ],
    phoneScreen: "NoShowScreen",
  },
  {
    label: "Deposits",
    title: "Get paid before they even show up",
    description:
      "Deposits are collected at booking time via Stripe. No-shows can\u2019t cost you \u2014 you\u2019ve already been paid. Refunds for eligible cancellations are automatic.",
    bullets: [
      "Deposit collected at booking via Stripe",
      "No-show = deposit retained automatically",
      "Refund before cutoff, keep after",
    ],
    phoneScreen: "NoShowScreen",
  },
  {
    label: "Slot Recovery",
    title: "Fill cancelled slots in minutes",
    description:
      "Cancelled bookings trigger automatic SMS offers to fill the gap \u2014 top-tier clients get first dibs.",
    bullets: [
      "SMS offers sent automatically on cancellation",
      "Top-tier clients offered first, then neutral, then risk",
      "Cooldowns prevent re-offering to the same client",
    ],
    phoneScreen: "SlotRecoveryScreen",
  },
  {
    label: "Calendar",
    title: "Your schedule, always full",
    description:
      "See today\u2019s appointments at a glance. Colour-coded slots show booked, available, and blocked times. Sync with Google Calendar in one click.",
    bullets: [
      "Week view with colour-coded availability",
      "Google Calendar sync",
      "Block time off without affecting your booking link",
    ],
    phoneScreen: "CalendarScreen",
  },
];

const NO_SHOW_SIGNALS = [
  { label: "Late cancellations", value: "2 in 90 days" },
  { label: "No-shows", value: "1 in 90 days" },
  { label: "Avg. arrival delay", value: "14 minutes" },
] as const;

const RISK_TREND = [
  { label: "W1", height: 35 },
  { label: "W2", height: 55 },
  { label: "W3", height: 42 },
  { label: "W4", height: 72 },
] as const;


type CalendarSlotState = "booked" | "open" | "held";

type CalendarSlot = {
  time: string;
  label: string;
  state: CalendarSlotState;
};

const CALENDAR_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"] as const;

const CALENDAR_SLOTS: CalendarSlot[] = [
  { time: "9:00", label: "Patricia \u00b7 Cut + Finish", state: "booked" },
  { time: "10:30", label: "Open slot", state: "open" },
  { time: "12:00", label: "Nancy \u00b7 Colour retouch", state: "booked" },
  { time: "2:30", label: "Held for waitlist", state: "held" },
  { time: "4:00", label: "Daniel \u00b7 Beard + fade", state: "booked" },
];

const CALENDAR_OPENINGS = [
  "1:00 PM \u00b7 Colour cancellation",
  "5:30 PM \u00b7 Nail refill cancellation",
] as const;

function getSlotStyles(state: CalendarSlotState) {
  if (state === "booked") {
    return "border-[var(--al-outline-variant)] bg-[var(--al-success-container)] text-[var(--al-success)]";
  }

  if (state === "held") {
    return "border-[var(--al-outline-variant)] bg-[var(--al-warning-container)] text-[var(--al-warning)]";
  }

  return "border-[var(--al-outline-variant)] bg-[var(--al-surface-container-lowest)] text-[var(--al-on-surface-variant)]";
}

const NoShowScreen = (
  <div className="flex h-full flex-col p-4" style={{ backgroundColor: "var(--al-surface-container-low)", color: "var(--al-on-surface)" }}>
    <div className="mb-3 flex items-center justify-between">
      <div className="flex items-center gap-2 text-primary">
        <span className="material-symbols-outlined" style={{ fontSize: "16px" }} aria-hidden="true">shield</span>
        <span className="text-xs font-semibold uppercase tracking-wider">Risk monitor</span>
      </div>
      <span className="font-mono rounded-full px-2 py-0.5 text-[10px] font-medium bg-[var(--al-surface-container)]" style={{ color: "var(--al-on-surface-variant)", fontVariantNumeric: "tabular-nums" }}>
        90-day history
      </span>
    </div>

    <div className="rounded-xl border border-[var(--al-outline-variant)] bg-[var(--al-surface-container-lowest)] p-3">
      <div className="mb-2 flex items-start justify-between gap-2">
        <div>
          <p className="text-sm font-semibold" style={{ color: "var(--al-on-surface)" }}>Jordan K.</p>
          <p className="text-[11px]" style={{ color: "var(--al-on-surface-variant)" }}>Next booking · Thu 2:30 PM</p>
        </div>
        <span className="rounded-full px-2 py-0.5 text-[10px] font-medium bg-[var(--al-status-negative-bg)] text-[var(--al-error-soft)]">
          Risk
        </span>
      </div>
      <div className="space-y-1.5">
        {NO_SHOW_SIGNALS.map((signal) => (
          <div key={signal.label} className="flex justify-between text-xs">
            <span style={{ color: "var(--al-on-surface-variant)" }}>{signal.label}</span>
            <span className="font-medium font-mono" style={{ color: "var(--al-on-surface)", fontVariantNumeric: "tabular-nums" }}>{signal.value}</span>
          </div>
        ))}
      </div>
    </div>

    <div className="mt-3 rounded-xl border border-[var(--al-outline-variant)] bg-[var(--al-surface-container-lowest)] p-3">
      <p className="text-[10px] font-semibold tracking-wide uppercase" style={{ color: "var(--al-on-surface-variant)" }}>
        Recommended policy
      </p>
      <p className="mt-1 text-xs font-medium font-mono" style={{ color: "var(--al-on-surface)", fontVariantNumeric: "tabular-nums" }}>Require 30% deposit + 24h cutoff</p>
      <p className="mt-0.5 text-[11px]" style={{ color: "var(--al-on-surface-variant)" }}>Applied once a client has booking history</p>
    </div>

    <div className="mt-3 rounded-xl border border-[var(--al-outline-variant)] bg-[var(--al-surface-container-lowest)] p-3">
      <p className="text-[10px] font-semibold tracking-wide uppercase" style={{ color: "var(--al-on-surface-variant)" }}>
        4-week risk trend
      </p>
      <div className="mt-2 flex h-10 items-end gap-1.5">
        {RISK_TREND.map((point) => (
          <div
            key={point.label}
            className="flex-1 rounded-t bg-[var(--al-status-negative-bg)]"
            style={{ height: `${point.height}%` }}
          />
        ))}
      </div>
      <div className="mt-1 flex justify-between text-[10px]" style={{ color: "var(--al-on-surface-variant)" }}>
        {RISK_TREND.map((point) => (
          <span key={point.label}>{point.label}</span>
        ))}
      </div>
    </div>

    <div className="mt-auto pt-3">
      <div className="font-mono rounded-full px-3 py-1.5 text-center text-xs font-medium bg-[var(--al-status-negative-bg)] text-[var(--al-error-soft)]" style={{ fontVariantNumeric: "tabular-nums" }}>
        1 high-risk client today
      </div>
    </div>
  </div>
);

const SlotRecoveryScreen = (
  <div className="flex h-full flex-col p-4" style={{ backgroundColor: "var(--al-surface-container-low)", color: "var(--al-on-surface)" }}>
    <div className="mb-3 flex items-center justify-between">
      <div className="flex items-center gap-2 text-primary">
        <span className="material-symbols-outlined" style={{ fontSize: "16px" }} aria-hidden="true">sync</span>
        <p className="text-xs font-semibold tracking-wide uppercase">Slot recovery</p>
      </div>
      <span className="rounded-full bg-[var(--al-success-container)] px-2 py-0.5 text-[10px] font-medium text-[var(--al-success)]">
        Active
      </span>
    </div>

    <div className="rounded-xl border border-[var(--al-outline-variant)] bg-[var(--al-surface-container-lowest)] p-3">
      <p className="mb-2 text-[10px] font-semibold tracking-wide uppercase" style={{ color: "var(--al-on-surface-variant)" }}>
        Outgoing SMS
      </p>
      <div className="rounded-lg bg-[var(--al-surface-container)] p-2.5 text-xs leading-relaxed" style={{ color: "var(--al-on-surface)" }}>
        Hi Sarah, a slot just opened tomorrow at 2pm for a Cut &amp; Finish. Reply{" "}
        <span className="font-bold">YES</span> to book. Reply{" "}
        <span className="font-bold">STOP</span> to opt out.
      </div>
    </div>

    <div className="mt-3 rounded-xl border border-[var(--al-outline-variant)] bg-[var(--al-surface-container-lowest)] p-3">
      <p className="mb-2 text-[10px] font-semibold tracking-wide uppercase" style={{ color: "var(--al-on-surface-variant)" }}>
        Offer status
      </p>
      <div className="space-y-1.5">
        <div className="flex justify-between text-xs">
          <span style={{ color: "var(--al-on-surface-variant)" }}>Offered to</span>
          <span className="font-medium font-mono" style={{ color: "var(--al-on-surface)", fontVariantNumeric: "tabular-nums" }}>1 of 3 eligible</span>
        </div>
        <div className="flex justify-between text-xs">
          <span style={{ color: "var(--al-on-surface-variant)" }}>Status</span>
          <span className="font-medium text-[var(--al-warning)]">{"\u25CF"} Awaiting reply</span>
        </div>
        <div className="flex justify-between text-xs">
          <span style={{ color: "var(--al-on-surface-variant)" }}>Expires</span>
          <span className="font-medium font-mono" style={{ color: "var(--al-on-surface)", fontVariantNumeric: "tabular-nums" }}>30 min</span>
        </div>
      </div>
    </div>

    <div className="mt-3 rounded-xl border border-[var(--al-outline-variant)] bg-[var(--al-surface-container-lowest)] p-3">
      <p className="mb-2 text-[10px] font-semibold tracking-wide uppercase" style={{ color: "var(--al-on-surface-variant)" }}>
        Offer queue
      </p>
      <div className="space-y-1.5">
        <div className="flex justify-between text-xs">
          <span className="font-medium text-primary">Sarah M.</span>
          <span className="text-[10px] text-primary">Top · offered</span>
        </div>
        <div className="flex justify-between text-xs">
          <span style={{ color: "var(--al-on-surface-variant)" }}>Nadia R.</span>
          <span className="text-[10px]" style={{ color: "var(--al-on-surface-variant)" }}>Neutral · next</span>
        </div>
        <div className="flex justify-between text-xs">
          <span style={{ color: "var(--al-on-surface-variant)" }}>Daniel P.</span>
          <span className="text-[10px]" style={{ color: "var(--al-on-surface-variant)" }}>Risk · queued</span>
        </div>
      </div>
    </div>

    <div className="mt-auto pt-3">
      <div className="rounded-full bg-[var(--al-success-container)] px-3 py-1.5 text-center text-xs font-medium text-[var(--al-success)]">
        Top-tier clients get priority
      </div>
    </div>
  </div>
);

const CalendarScreen = (
  <div className="flex h-full flex-col p-4" style={{ backgroundColor: "var(--al-surface-container-low)", color: "var(--al-on-surface)" }}>
    <div className="mb-3 flex items-center justify-between">
      <div className="flex items-center gap-2 text-primary">
        <span className="material-symbols-outlined" style={{ fontSize: "16px" }} aria-hidden="true">calendar_month</span>
        <p className="text-xs font-semibold tracking-wide uppercase">Week calendar</p>
      </div>
      <span className="font-mono rounded-full bg-[var(--al-success-container)] px-2 py-0.5 text-[10px] font-medium text-[var(--al-success)]" style={{ fontVariantNumeric: "tabular-nums" }}>
        83% utilised
      </span>
    </div>

    <div className="mb-3 grid grid-cols-5 gap-1">
      {CALENDAR_DAYS.map((day, index) => {
        const isActiveDay = day === "Wed";
        return (
          <div
            key={day}
            className={`rounded-lg py-1 text-center ${isActiveDay ? "bg-[var(--al-success-container)]" : "bg-[var(--al-surface-container-lowest)] border border-[var(--al-outline-variant)]"}`}
          >
            <p className="text-[10px] font-medium" style={{ color: "var(--al-on-surface-variant)" }}>{day}</p>
            <p className={`font-mono text-[11px] font-semibold ${isActiveDay ? "text-[var(--al-success)]" : ""}`} style={isActiveDay ? { fontVariantNumeric: "tabular-nums" } : { color: "var(--al-on-surface)", fontVariantNumeric: "tabular-nums" }}>
              {19 + index}
            </p>
          </div>
        );
      })}
    </div>

    <div className="space-y-1.5">
      {CALENDAR_SLOTS.map((slot) => (
        <div
          key={`${slot.time}-${slot.label}`}
          className={`rounded-lg border px-2.5 py-1.5 ${getSlotStyles(slot.state)}`}
        >
          <p className="font-mono text-[10px] font-semibold" style={{ fontVariantNumeric: "tabular-nums" }}>{slot.time}</p>
          <p className="text-[11px]">{slot.label}</p>
        </div>
      ))}
    </div>

    <div className="mt-3 rounded-xl border border-[var(--al-outline-variant)] bg-[var(--al-surface-container-lowest)] p-3">
      <p className="text-[10px] font-semibold tracking-wide uppercase" style={{ color: "var(--al-on-surface-variant)" }}>
        Openings to recover
      </p>
      <div className="mt-2 space-y-1.5">
        {CALENDAR_OPENINGS.map((opening) => (
          <div key={opening} className="font-mono rounded-md bg-[var(--al-warning-container)] px-2 py-1 text-[11px] text-[var(--al-warning)]" style={{ fontVariantNumeric: "tabular-nums" }}>
            {opening}
          </div>
        ))}
      </div>
    </div>

    <div className="mt-auto pt-3">
      <p className="font-mono rounded-full bg-[var(--al-surface-container)] px-3 py-1.5 text-center text-xs font-medium" style={{ color: "var(--al-on-surface-variant)", fontVariantNumeric: "tabular-nums" }}>
        2 cancellation windows detected
      </p>
    </div>
  </div>
);

const slideVariants = {
  enter: (direction: number) => ({ x: direction > 0 ? 300 : -300, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (direction: number) => ({ x: direction > 0 ? -300 : 300, opacity: 0 }),
};

const reducedMotionVariants = {
  enter: {},
  center: {},
  exit: {},
};

function renderPhoneScreen(screen: SlideScreen) {
  if (screen === "NoShowScreen") {
    return NoShowScreen;
  }
  if (screen === "SlotRecoveryScreen") {
    return SlotRecoveryScreen;
  }
  return CalendarScreen;
}

export default function FeaturesCarousel() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const reducedMotion = useReducedMotion();

  const setSlide = (index: number) => {
    if (index === activeIndex) {
      return;
    }
    setDirection(index > activeIndex ? 1 : -1);
    setActiveIndex(index);
  };

  const handleDragEnd = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.x < -50) {
      setDirection(1);
      setActiveIndex((value) => Math.min(value + 1, SLIDES.length - 1));
    } else if (info.offset.x > 50) {
      setDirection(-1);
      setActiveIndex((value) => Math.max(value - 1, 0));
    }
  };

  const activeSlide = SLIDES[activeIndex] ?? SLIDES[0]!;

  return (
    <section id="features" className="bg-[var(--al-surface-container)] py-24" aria-label="Product features">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto mb-10 max-w-3xl text-center">
          <span
            className="text-[11px] font-[800] tracking-[.2em] uppercase"
            style={{ color: "var(--al-on-surface-variant)", opacity: 0.55 }}
          >
            Product features
          </span>
          <h2 className="mt-4 text-[44px] font-[800] leading-[1.1] tracking-[-0.02em]" style={{ color: "var(--al-on-surface)" }}>Everything you need to run a full calendar</h2>
        </div>

        <div className="mb-8 flex flex-wrap justify-center gap-2" role="tablist">
          {SLIDES.map((slide, index) => (
            <button
              key={slide.label}
              type="button"
              role="tab"
              aria-selected={index === activeIndex}
              aria-controls="features-tabpanel"
              id={`features-tab-${index}`}
              onClick={() => setSlide(index)}
              className={
                index === activeIndex
                  ? "cursor-pointer rounded-full bg-primary px-5 py-2 text-[14px] font-[800] text-[var(--al-on-primary)] transition-colors duration-200"
                  : "bg-[var(--al-surface-container)] cursor-pointer rounded-full border border-[var(--al-outline-variant)] px-5 py-2 text-[14px] font-[800] transition-colors duration-200"
              }
              style={index === activeIndex ? undefined : { color: "var(--al-on-surface-variant)" }}
            >
              {slide.label}
            </button>
          ))}
        </div>

        <div className="mx-auto mb-12 h-1 w-full max-w-md overflow-hidden rounded-full bg-[var(--al-surface-container)]">
          <div
            className="h-full rounded-full bg-primary transition-all duration-300"
            style={{ width: `${((activeIndex + 1) / SLIDES.length) * 100}%` }}
          />
        </div>

        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={activeIndex}
            custom={direction}
            variants={reducedMotion ? reducedMotionVariants : slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={reducedMotion ? { duration: 0 } : { duration: 0.3, ease: "easeInOut" }}
            drag={reducedMotion ? false : "x"}
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.1}
            onDragEnd={handleDragEnd}
            className="grid cursor-grab grid-cols-1 items-center gap-12 active:cursor-grabbing lg:grid-cols-2"
            role="tabpanel"
            id="features-tabpanel"
            aria-labelledby={`features-tab-${activeIndex}`}
          >
            <div>
              <p
                className="mb-3 text-[11px] font-[800] tracking-[.2em] uppercase"
                style={{ color: "var(--al-on-surface-variant)", opacity: 0.55 }}
              >
                {activeSlide.label}
              </p>
              <h3 className="mb-4 text-[30px] font-[800]" style={{ color: "var(--al-on-surface)" }}>{activeSlide.title}</h3>
              <p className="mb-6 text-[16px] leading-relaxed" style={{ color: "var(--al-on-surface-variant)" }}>{activeSlide.description}</p>
              <ul className="space-y-3">
                {activeSlide.bullets.map((bullet) => (
                  <li key={bullet} className="flex items-start gap-3">
                    <span className="material-symbols-outlined mt-0.5 shrink-0 text-primary" style={{ fontSize: "16px" }} aria-hidden="true">check</span>
                    <span className="text-[16px]" style={{ color: "var(--al-on-surface-variant)" }}>{bullet}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex justify-center">
              <PhoneMockup>
                {renderPhoneScreen(activeSlide.phoneScreen)}
              </PhoneMockup>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}

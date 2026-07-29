"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import { PhoneMockup } from "@/components/landing/phone-mockup";
import type { Variants } from "framer-motion";

const containerVariants: Variants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.15 },
  },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 30 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: [0, 0, 0.2, 1] },
  },
};

type HeroAppointmentStatus = "top" | "neutral" | "risk";

type HeroAppointment = {
  time: string;
  name: string;
  service: string;
  status: HeroAppointmentStatus;
};

const HERO_DAYS = [
  { label: "M", date: 17 },
  { label: "T", date: 18 },
  { label: "W", date: 19 },
  { label: "T", date: 20 },
  { label: "F", date: 21 },
  { label: "S", date: 22 },
  { label: "S", date: 23 },
] as const;

const HERO_APPOINTMENTS: HeroAppointment[] = [
  { time: "9:00 AM", name: "Sarah M.", service: "Balayage refresh", status: "top" },
  { time: "10:30 AM", name: "Jordan K.", service: "Boiler service", status: "neutral" },
  { time: "12:15 PM", name: "Priya N.", service: "EICR inspection", status: "top" },
  { time: "2:00 PM", name: "Taylor R.", service: "Mobile valet · full", status: "risk" },
];

const HERO_METRICS = [
  { label: "Booked", value: "4/8" },
  { label: "Revenue", value: "£462" },
  { label: "At risk", value: "1" },
] as const;

function getStatusConfig(status: HeroAppointmentStatus) {
  if (status === "top") {
    return { label: "Top", classes: "bg-[var(--al-success-container)] text-[var(--al-success)]" };
  }

  if (status === "risk") {
    return { label: "Risk", classes: "bg-[rgba(168,41,74,0.10)] text-[var(--al-error-soft)]" };
  }

  return { label: "Neutral", classes: "bg-[var(--al-surface-container)] text-[var(--al-on-surface-variant)]" };
}

export default function HeroSection() {
  const reducedMotion = useReducedMotion();

  return (
    <section aria-label="Hero" className="relative -mt-16 min-h-screen overflow-hidden bg-[var(--al-surface)]">
      <Image
        src="https://images.unsplash.com/photo-1556740758-90de374c12ad?w=2400&q=80"
        alt=""
        aria-hidden="true"
        fill
        priority={true}
        unoptimized
        sizes="100vw"
        className="object-cover object-center"
      />

      <div className="absolute inset-0" style={{ background: "linear-gradient(96deg, #001e40 0%, #001e40 30%, rgba(0,30,64,.9) 44%, rgba(0,30,64,.34) 64%, rgba(0,30,64,.06) 100%)" }} />

      <div className="relative z-10 mx-auto grid min-h-screen max-w-7xl grid-cols-1 items-center gap-12 px-4 pt-32 pb-16 sm:px-6 lg:grid-cols-2 lg:px-8">
        <motion.div
          variants={containerVariants}
          initial={reducedMotion ? "visible" : "hidden"}
          animate="visible"
          className="space-y-6"
        >
          <motion.div variants={itemVariants}>
            <span
              className="text-[11px] font-[800] tracking-[.2em] uppercase"
              style={{ color: "rgba(255,255,255,.55)" }}
            >
              For service businesses that run on appointments
            </span>
          </motion.div>

          <motion.div variants={itemVariants}>
            <h1 className="font-[800] leading-[1.04] tracking-[-0.02em] text-[40px] text-white lg:text-[68px]">
              Stop losing money
              <br />
              to no-shows
            </h1>
          </motion.div>

          <motion.div variants={itemVariants}>
            <p
              className="max-w-lg text-[18px] leading-relaxed"
              style={{ color: "rgba(255,255,255,.75)" }}
            >
              ShowUp protects your income with smart client scoring, automated deposits, and
              instant slot recovery.
            </p>
          </motion.div>

          <motion.div variants={itemVariants} className="flex flex-wrap gap-4">
            <motion.a
              href="/register"
              whileHover={reducedMotion ? {} : { scale: 1.02 }}
              transition={{ duration: 0.15 }}
              className="cursor-pointer rounded-xl bg-gradient-to-br from-[#001e40] to-[#003366] px-8 py-3 text-[14px] font-[800] text-white shadow-[0_14px_28px_rgba(0,30,64,0.2)] transition-opacity duration-200 hover:opacity-[0.92] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--al-surface)]"
            >
              Start Free Trial
            </motion.a>
            <motion.a
              href="#how-it-works"
              whileHover={reducedMotion ? {} : { scale: 1.02 }}
              transition={{ duration: 0.15 }}
              className="cursor-pointer rounded-xl border border-white/25 px-8 py-3 text-[14px] font-[800] text-white transition-colors duration-200 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--al-surface)]"
            >
              See How It Works
            </motion.a>
          </motion.div>

          <motion.div variants={itemVariants} className="flex items-center gap-4">
            <span
              className="text-[14px]"
              style={{ color: "rgba(255,255,255,.55)" }}
            >
              14 days / Free trial
            </span>
            <span
              className="text-[14px]"
              style={{ color: "rgba(255,255,255,.55)" }}
            >
              No card / To start
            </span>
          </motion.div>
        </motion.div>

        <div className="flex justify-center lg:justify-end">
          <div className={reducedMotion ? "" : "animate-float"}>
            <PhoneMockup>
              <div className="flex h-full flex-col bg-[var(--al-surface)] text-[var(--al-on-surface)]">
                <div className="border-b border-[var(--al-outline-variant)] bg-[var(--al-surface-container)] px-4 py-3">
                  <div className="mb-1 flex items-center justify-between">
                    <p
                      className="text-xs font-mono"
                      style={{ color: "var(--al-on-surface-variant)", fontVariantNumeric: "tabular-nums" }}
                    >
                      Today · Feb 19
                    </p>
                    <span className="rounded-full bg-[var(--al-success-container)] px-2 py-0.5 text-[10px] font-medium text-[var(--al-success)]">
                      Synced
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-[var(--al-on-surface)]">Your day at a glance</p>
                </div>

                <div className="border-b border-[var(--al-outline-variant)] bg-[var(--al-surface-container)] px-2 py-2">
                  <div className="grid grid-cols-7 gap-1">
                    {HERO_DAYS.map((day, index) => {
                      const isActiveDay = index === 2;
                      return (
                        <div
                          key={`${day.label}-${day.date}`}
                          className={`rounded-lg py-1 text-center ${isActiveDay ? "bg-[var(--al-success-container)]" : "bg-[var(--al-surface-container)]"}`}
                        >
                          <p
                            className="text-[10px] font-medium"
                            style={{ color: "var(--al-on-surface-variant)" }}
                          >
                            {day.label}
                          </p>
                          <p
                            className={`text-[11px] font-semibold font-mono ${isActiveDay ? "text-[var(--al-success)]" : "text-[var(--al-on-surface)]"}`}
                            style={{ fontVariantNumeric: "tabular-nums" }}
                          >
                            {day.date}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="flex-1 space-y-2 overflow-hidden px-3 py-3">
                  {HERO_APPOINTMENTS.map((appointment) => {
                    const status = getStatusConfig(appointment.status);

                    return (
                      <div
                        key={`${appointment.time}-${appointment.name}`}
                        className="rounded-xl border border-[var(--al-outline-variant)] bg-[var(--al-surface-container)] px-3 py-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p
                              className="text-[10px] font-semibold font-mono tracking-wide uppercase"
                              style={{ color: "var(--al-on-surface-variant)", fontVariantNumeric: "tabular-nums" }}
                            >
                              {appointment.time}
                            </p>
                            <p className="text-xs font-semibold text-[var(--al-on-surface)]">{appointment.name}</p>
                            <p
                              className="text-[11px]"
                              style={{ color: "var(--al-on-surface-variant)" }}
                            >
                              {appointment.service}
                            </p>
                          </div>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${status.classes}`}
                          >
                            {status.label}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="grid grid-cols-3 gap-2 border-t border-[var(--al-outline-variant)] bg-[var(--al-surface-container)] px-3 py-2">
                  {HERO_METRICS.map((metric) => (
                    <div key={metric.label} className="rounded-lg bg-[var(--al-surface)] px-2 py-1.5 text-center">
                      <p
                        className="text-[10px]"
                        style={{ color: "var(--al-on-surface-variant)" }}
                      >
                        {metric.label}
                      </p>
                      <p className="text-xs font-semibold font-mono text-[var(--al-on-surface)]" style={{ fontVariantNumeric: "tabular-nums" }}>{metric.value}</p>
                    </div>
                  ))}
                </div>
              </div>
            </PhoneMockup>
          </div>
        </div>
      </div>

      <p
        className="absolute bottom-3 right-4 z-10 text-[10px]"
        style={{ color: "rgba(255,255,255,.4)" }}
      >
        Photo by{" "}
        <a
          href="https://unsplash.com/@blakewisz"
          target="_blank"
          rel="noopener noreferrer"
          className="underline"
        >
          Blake Wisz
        </a>{" "}
        on{" "}
        <a
          href="https://unsplash.com"
          target="_blank"
          rel="noopener noreferrer"
          className="underline"
        >
          Unsplash
        </a>
      </p>
    </section>
  );
}

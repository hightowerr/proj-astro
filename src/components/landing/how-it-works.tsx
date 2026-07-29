"use client";

import { motion, useReducedMotion } from "framer-motion";

type Step = {
  number: string;
  Icon: string;
  title: string;
  description: string;
};

const steps: Step[] = [
  {
    number: "01",
    Icon: "event_upcoming",
    title: "Clients book and pay a deposit",
    description:
      "Share your booking link. Clients pick a time, pay a deposit upfront, and get an instant SMS confirmation.",
  },
  {
    number: "02",
    Icon: "shield",
    title: "ShowUp protects your schedule",
    description:
      "Risk clients are flagged automatically. Late cancellations keep your deposit - your time is never wasted.",
  },
  {
    number: "03",
    Icon: "autorenew",
    title: "Cancelled slots fill themselves",
    description:
      "When someone cancels, ShowUp offers the slot to your best available clients. Your calendar stays full without you lifting a finger.",
  },
];

export default function HowItWorks() {
  const reducedMotion = useReducedMotion();
  const initial = reducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 };
  const getTransition = (index: number) =>
    reducedMotion ? { duration: 0 } : { duration: 0.5, delay: index * 0.15 };

  return (
    <section id="how-it-works" aria-label="How it works" className="scroll-mt-20 py-24" style={{ background: "var(--al-surface-container)" }}>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <span className="text-[11px] font-[800] tracking-[.2em] uppercase" style={{ color: "var(--al-on-surface-variant)", opacity: 0.55 }}>
            How it works
          </span>
          <h2 className="mt-4 mb-4 text-[44px] font-[800] leading-[1.1] tracking-[-0.02em]" style={{ color: "var(--al-on-surface)" }}>From booking to protected revenue</h2>
          <p className="mx-auto max-w-2xl text-lg" style={{ color: "var(--al-on-surface-variant)" }}>
            Three steps, then it runs without you.
          </p>
        </div>

        <div className="relative mx-auto mt-16 max-w-5xl">
          <div className="from-primary/20 via-primary to-primary/20 absolute top-14 left-[20%] right-[20%] hidden h-0.5 bg-gradient-to-r md:block" />

          <div className="relative grid grid-cols-1 gap-8 md:grid-cols-3">
            {steps.map((step, index) => (
              <motion.div
                key={step.number}
                initial={initial}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={getTransition(index)}
                className="relative rounded-2xl border border-[var(--al-outline-variant)] p-8"
                style={{ background: "var(--al-surface)" }}
              >
                <div className="mb-2 text-7xl leading-none font-black font-mono text-primary/20">
                  {step.number}
                </div>
                <div className="mb-4">
                  <span className="material-symbols-outlined text-primary" style={{ fontSize: "32px" }} aria-hidden="true">{step.Icon}</span>
                </div>
                <h3 className="mb-2 text-[18px] font-[800]" style={{ color: "var(--al-on-surface)" }}>{step.title}</h3>
                <p className="text-[16px] leading-relaxed" style={{ color: "var(--al-on-surface-variant)" }}>{step.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

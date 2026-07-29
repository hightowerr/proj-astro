"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

const FAQ_ITEMS = [
  {
    q: "What happens if a client no-shows?",
    a: "ShowUp retains the deposit automatically and updates the client's reliability score. Two or more no-shows within 90 days flags them as a risk client, so you can decide whether to accept future bookings from them.",
  },
  {
    q: "Can clients cancel and get a refund?",
    a: "Cancelling before your cutoff window triggers a full automatic refund - no awkward conversations needed. After the cutoff, you keep the deposit. You set the cutoff (e.g. 24 hours) when you configure your policy.",
  },
  {
    q: "How long does it take to get started?",
    a: "Set your availability, cancellation policy, and deposit amount — you can be live and taking bookings in minutes.",
  },
  {
    q: "Is there a free trial?",
    a: "Yes - 14-day free trial, no credit card required. Every feature is available during the trial, including smart client scoring, slot recovery, and Stripe deposits.",
  },
  {
    q: "Can I cancel anytime?",
    a: "ShowUp is month-to-month, no contracts. Cancel from your account settings at any time. Your data is exported on request.",
  },
  {
    q: "Which calendar and payment apps does ShowUp work with?",
    a: "ShowUp integrates with Google Calendar and processes payments via Stripe. SMS confirmations go out through Twilio. Additional integrations are on the roadmap.",
  },
] as const;

export default function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const reducedMotion = useReducedMotion();

  const toggle = (index: number) => {
    setOpenIndex((previous) => (previous === index ? null : index));
  };

  return (
    <section id="faq" aria-label="Frequently asked questions" className="py-24 scroll-mt-20" style={{ background: "var(--al-surface-container)" }}>
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <div className="mb-16 text-center">
          <span className="text-[11px] font-[800] tracking-[.2em] uppercase" style={{ color: "var(--al-on-surface-variant)", opacity: 0.55 }}>
            FAQ
          </span>
          <h2 className="mt-4 mb-4 text-[44px] font-[800] leading-[1.1] tracking-[-0.02em]" style={{ color: "var(--al-on-surface)" }}>Common questions</h2>
          <p className="text-[18px]" style={{ color: "var(--al-on-surface-variant)" }}>Everything you need to know about ShowUp.</p>
        </div>

        <div className="divide-y divide-[var(--al-outline-variant)]">
          {FAQ_ITEMS.map((item, index) => {
            const isOpen = openIndex === index;

            return (
              <div key={item.q}>
                <h3>
                  <button
                    type="button"
                    id={`faq-q-${index}`}
                    onClick={() => toggle(index)}
                    aria-expanded={isOpen}
                    aria-controls={`faq-answer-${index}`}
                    className="group flex w-full cursor-pointer items-center justify-between py-5 text-left"
                  >
                    <span
                      className="text-[18px] font-[700] transition-colors duration-200"
                      style={isOpen ? { color: "var(--al-on-surface)" } : { color: "var(--al-on-surface-variant)" }}
                    >
                      {item.q}
                    </span>
                    <motion.span
                      animate={reducedMotion ? {} : { rotate: isOpen ? 180 : 0 }}
                      transition={{ duration: 0.2 }}
                      className="ml-4 shrink-0"
                    >
                      <span className="material-symbols-outlined" style={{ fontSize: "20px", color: "var(--al-on-surface-variant)" }} aria-hidden="true">expand_more</span>
                    </motion.span>
                  </button>
                </h3>

                <div id={`faq-answer-${index}`} role="region" aria-labelledby={`faq-q-${index}`}>
                  <AnimatePresence initial={false}>
                    {isOpen ? (
                      <motion.div
                        initial={reducedMotion ? false : { height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={reducedMotion ? {} : { height: 0, opacity: 0 }}
                        transition={{ duration: 0.25, ease: "easeInOut" }}
                        style={{ overflow: "hidden" }}
                      >
                        <p className="pb-5 text-[16px] leading-relaxed" style={{ color: "var(--al-on-surface-variant)" }}>{item.a}</p>
                      </motion.div>
                    ) : null}
                  </AnimatePresence>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

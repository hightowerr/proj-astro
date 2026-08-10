"use client";

import Link from "next/link";

export interface TimelineEntry {
  text: string;
  timestamp: string;
  link?: { href: string; label: string };
  dotStyle: "filled" | "unfilled";
}

export function TimelineBlock({ entries }: { entries: TimelineEntry[] }) {
  if (entries.length === 0) return null;

  return (
    <div role="list" className="space-y-0">
      {entries.map((entry, i) => {
        const isLast = i === entries.length - 1;
        return (
          <div key={i} role="listitem" className="flex gap-3" style={{ minHeight: 44 }}>
            {/* Dot + vertical line */}
            <div className="flex flex-col items-center" aria-hidden="true" style={{ width: 16 }}>
              <div
                className="shrink-0 rounded-full mt-1.5"
                style={{
                  width: 8,
                  height: 8,
                  background:
                    entry.dotStyle === "filled"
                      ? "var(--al-primary)"
                      : "var(--al-surface-container-high)",
                  border:
                    entry.dotStyle === "unfilled"
                      ? "1.5px solid var(--al-outline-variant)"
                      : "none",
                }}
              />
              {!isLast && (
                <div
                  className="flex-1"
                  style={{
                    width: 1.5,
                    background: "var(--al-outline-variant)",
                    opacity: 0.4,
                    marginTop: 4,
                    marginBottom: 4,
                  }}
                />
              )}
            </div>
            {/* Content */}
            <div className="flex-1 pb-3">
              <p
                className="text-sm font-medium"
                style={{ color: "var(--al-on-surface)" }}
              >
                {entry.text}
              </p>
              {entry.link && (
                <Link
                  href={entry.link.href}
                  className="inline-flex items-center gap-1 text-xs font-semibold no-underline mt-0.5"
                  style={{ color: "var(--al-primary)" }}
                >
                  {entry.link.label}
                  <span
                    className="material-symbols-outlined"
                    style={{ fontSize: 14 }}
                    aria-hidden="true"
                  >
                    arrow_forward
                  </span>
                </Link>
              )}
              <p
                className="text-xs mt-0.5"
                style={{
                  fontFamily: "var(--al-font-mono)",
                  color: "var(--al-on-surface-variant)",
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {entry.timestamp}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

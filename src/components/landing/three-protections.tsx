import Image from "next/image";

const PROTECTIONS = [
  {
    icon: "shield",
    title: "Clients are scored",
    description:
      "Reliability tiers built from 90-day no-show, cancellation, and deposit history.",
  },
  {
    icon: "payments",
    title: "Deposits are held",
    description:
      "Collected at booking via Stripe, sized to the client's tier, kept after your cutoff.",
  },
  {
    icon: "autorenew",
    title: "Gaps are re-sold",
    description:
      "Cancelled slots go out by SMS to your best available clients within 30 minutes.",
  },
] as const;

export default function ThreeProtections() {
  return (
    <section aria-label="Three protections" className="py-24" style={{ background: "var(--al-surface)" }}>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-16 lg:grid-cols-2">
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl shadow-2xl">
            <Image
              src="https://images.unsplash.com/photo-1623171678074-1b04ff0e694f?w=800&q=80"
              alt=""
              aria-hidden="true"
              fill
              unoptimized
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="object-cover"
            />
          </div>

          <div>
            <p
              className="mb-3 text-[11px] font-[800] uppercase tracking-[.2em]"
              style={{ color: "var(--al-on-surface-variant)", opacity: 0.55 }}
            >
              Why it works
            </p>
            <h2
              className="mb-4 text-[36px] font-[800]"
              style={{ color: "var(--al-primary)" }}
            >
              Three protections, working together
            </h2>
            <p
              className="mb-8 text-lg leading-relaxed"
              style={{ color: "var(--al-on-surface-variant)" }}
            >
              Scoring, deposits, and recovery aren&apos;t separate tools — each one covers what the last can&apos;t.
            </p>

            <div className="space-y-6">
              {PROTECTIONS.map((item) => (
                <div key={item.title} className="flex gap-4">
                  <span
                    className="material-symbols-outlined shrink-0"
                    style={{ fontSize: "28px", color: "var(--al-primary)" }}
                    aria-hidden="true"
                  >
                    {item.icon}
                  </span>
                  <div>
                    <h3
                      className="mb-1 text-[16px] font-[800]"
                      style={{ color: "var(--al-on-surface)" }}
                    >
                      {item.title}
                    </h3>
                    <p
                      className="text-[16px] leading-relaxed"
                      style={{ color: "var(--al-on-surface-variant)" }}
                    >
                      {item.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <p className="mt-6 text-xs" style={{ color: "var(--al-on-surface-variant)", opacity: 0.65 }}>
              Photo by{" "}
              <a
                href="https://unsplash.com/@guilhermepetri"
                target="_blank"
                rel="noopener noreferrer"
                className="underline"
              >
                Guilherme Petri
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
          </div>
        </div>
      </div>
    </section>
  );
}

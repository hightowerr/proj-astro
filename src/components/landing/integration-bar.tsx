const INTEGRATIONS = [
  {
    icon: "calendar_month",
    name: "Google Calendar",
    detail: "Two-way sync",
  },
  {
    icon: "payments",
    name: "Stripe",
    detail: "PCI-compliant deposits",
  },
  {
    icon: "sms",
    name: "SMS",
    detail: "Confirmations & offers",
  },
] as const;

export default function IntegrationBar() {
  return (
    <section
      aria-label="Integrations"
      className="border-y py-10"
      style={{
        background: "var(--al-surface-container-lowest)",
        borderColor: "var(--al-outline-variant)",
      }}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center gap-6 sm:flex-row sm:justify-center sm:gap-12">
          <p
            className="text-[11px] font-[800] uppercase tracking-[.2em]"
            style={{ color: "var(--al-on-surface-variant)", opacity: 0.55 }}
          >
            Works with
          </p>

          <div className="flex flex-wrap items-center justify-center gap-8">
            {INTEGRATIONS.map((item) => (
              <div key={item.name} className="flex items-center gap-3">
                <span
                  className="material-symbols-outlined"
                  style={{ fontSize: "24px", color: "var(--al-primary)" }}
                  aria-hidden="true"
                >
                  {item.icon}
                </span>
                <div>
                  <p
                    className="text-[14px] font-[700]"
                    style={{ color: "var(--al-on-surface)" }}
                  >
                    {item.name}
                  </p>
                  <p
                    className="text-xs"
                    style={{ color: "var(--al-on-surface-variant)" }}
                  >
                    {item.detail}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <p
            className="text-[14px]"
            style={{ color: "var(--al-on-surface-variant)" }}
          >
            Connected in one click during setup.
          </p>
        </div>
      </div>
    </section>
  );
}

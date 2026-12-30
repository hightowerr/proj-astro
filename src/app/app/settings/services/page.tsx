import { db } from "@/lib/db";
import { DEFAULT_SHOP_CURRENCY } from "@/lib/money";
import { getBookingSettingsForShop } from "@/lib/queries/appointments";
import { getEventTypesForShop } from "@/lib/queries/event-types";
import { requireShopAuth } from "@/lib/session";
import { ServicesEditorShell } from "./services-editor-shell";
import type { ServiceRow, ShopContext } from "./types";

export default async function ServicesPage() {
  const { shop } = await requireShopAuth();

  const [eventTypeRows, settings, policy, calendarConnection] = await Promise.all([
    getEventTypesForShop(shop.id),
    getBookingSettingsForShop(shop.id),
    db.query.shopPolicies.findFirst({
      where: (table, { eq }) => eq(table.shopId, shop.id),
      columns: { depositAmountCents: true, currency: true },
    }),
    db.query.calendarConnections.findFirst({
      where: (table, { and, eq, isNull }) =>
        and(eq(table.shopId, shop.id), isNull(table.deletedAt)),
      columns: { id: true },
    }),
  ]);

  const hasCalendarConnection = Boolean(calendarConnection);

  const shopContext: ShopContext = {
    slotMinutes: settings?.slotMinutes ?? 60,
    defaultBufferMinutes: (settings?.defaultBufferMinutes ?? 0) as 0 | 5 | 10,
    defaultDepositCents: policy?.depositAmountCents ?? null,
    currency: policy?.currency ?? DEFAULT_SHOP_CURRENCY,
    bookingBaseUrl: `${process.env.NEXT_PUBLIC_APP_URL ?? ""}/book/${shop.slug}`,
  };

  const services: ServiceRow[] = eventTypeRows.map((eventType) => ({
    id: eventType.id,
    name: eventType.name,
    description: eventType.description,
    durationMinutes: eventType.durationMinutes,
    bufferMinutes: eventType.bufferMinutes as 0 | 5 | 10 | null,
    depositAmountCents: eventType.depositAmountCents,
    isVirtual: eventType.isVirtual,
    isHidden: eventType.isHidden,
    isActive: eventType.isActive,
    isDefault: eventType.isDefault,
  }));

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-7xl px-6 py-16 lg:px-12">
        <header className="mb-12 max-w-full">
          <div className="al-eyebrow mb-6">
            <span>Settings</span>
            <span
              aria-hidden="true"
              className="material-symbols-outlined text-[10px]"
            >
              chevron_right
            </span>
            <span className="text-al-primary opacity-100">Service Catalog</span>
          </div>
          <h1 className="al-page-title mb-4">
            Services Management
          </h1>
          <p className="al-lede max-w-2xl">
            Define your craft. Configure service durations, buffers, and bespoke deposit
            requirements.
          </p>
        </header>

        <ServicesEditorShell
          services={services}
          shopContext={shopContext}
          hasCalendarConnection={hasCalendarConnection}
        />
      </div>
    </div>
  );
}

import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/lib/db";
import { calendarConnections } from "@/lib/schema";

export async function getEventTypesForShop(
  shopId: string,
  filters?: {
    isActive?: boolean;
    isHidden?: boolean;
    excludeVirtualIfNoCalendar?: boolean;
  }
) {
  const rows = await db.query.eventTypes.findMany({
    where: (table, { and, eq }) =>
      and(
        eq(table.shopId, shopId),
        filters?.isActive !== undefined
          ? eq(table.isActive, filters.isActive)
          : undefined,
        filters?.isHidden !== undefined
          ? eq(table.isHidden, filters.isHidden)
          : undefined
      ),
    orderBy: (table, { asc }) => [asc(table.sortOrder), asc(table.createdAt)],
  });

  if (!filters?.excludeVirtualIfNoCalendar) return rows;

  // Check whether the shop has an active calendar connection
  const [connection] = await db
    .select({ id: calendarConnections.id })
    .from(calendarConnections)
    .where(
      and(
        eq(calendarConnections.shopId, shopId),
        isNull(calendarConnections.deletedAt)
      )
    )
    .limit(1);

  if (connection) return rows;

  // No calendar connected — hide virtual services from the public page
  return rows.filter((r) => !r.isVirtual);
}

export async function getEventTypeById(id: string) {
  return db.query.eventTypes.findFirst({
    where: (table, { eq }) => eq(table.id, id),
  });
}

export async function hasActiveCalendarConnection(shopId: string) {
  const [connection] = await db
    .select({ id: calendarConnections.id })
    .from(calendarConnections)
    .where(
      and(
        eq(calendarConnections.shopId, shopId),
        isNull(calendarConnections.deletedAt)
      )
    )
    .limit(1);

  return !!connection;
}

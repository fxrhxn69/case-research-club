import "server-only";
import { and, eq, inArray, ne, sql } from "drizzle-orm";
import { cache } from "react";
import { event, eventRegistration, getDb, siteContent } from "@/db";

/** A published event, or undefined. */
export const getEvent = cache(async (slug: string) => {
  const [row] = await (await getDb()).select().from(event).where(and(eq(event.slug, slug), eq(event.published, true)));
  return row;
});

/** People registered, counting teammates and leaving out cancelled entries. */
export async function placesTaken(eventId: string) {
  const [row] = await (await getDb())
    .select({ n: sql<number>`coalesce(sum(1 + jsonb_array_length(${eventRegistration.teammates})), 0)::int` })
    .from(eventRegistration)
    .where(and(eq(eventRegistration.eventId, eventId), ne(eventRegistration.status, "cancelled")));
  return row.n;
}

export async function getContent(keys: string[]): Promise<Record<string, string | undefined>> {
  const rows = await (await getDb()).select().from(siteContent).where(inArray(siteContent.key, keys));
  return Object.fromEntries(rows.map((r) => [r.key, r.value.trim() || undefined]));
}

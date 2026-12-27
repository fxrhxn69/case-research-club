import { and, desc, eq, ne, sql } from "drizzle-orm";
import Link from "next/link";
import { admin as c, PageHead, SampleTag, Table } from "@/components/admin/ui";
import { event, eventRegistration as r, getDb } from "@/db";
import { one, type Search } from "@/lib/admin/queries";
import { formatDateTime } from "@/lib/format";
import { requirePage } from "@/lib/session";

export const metadata = { title: "Events" };
export default async function Events({ searchParams }: { searchParams: Search }) {
  await requirePage("admin", "/admin/events");
  const list = await (await getDb()).select({
    id: event.id, title: event.title, type: event.type, startsAt: event.startsAt, published: event.published, sample: event.sample, capacity: event.capacity,
    recap: event.recap, registered: sql<number>`coalesce(sum(case when ${r.id} is null then 0 else 1 + jsonb_array_length(${r.teammates}) end), 0)::int`,
  }).from(event).leftJoin(r, and(eq(r.eventId, event.id), ne(r.status, "cancelled"))).groupBy(event.id).orderBy(desc(event.startsAt));
  const now = new Date();
  const table = (caption: string, events: typeof list, empty: string) => (
    <section className={c.block}>
      <h2>{caption}</h2>
      <Table caption={caption} head={["Event", "Starts", "On the site", "Registered"]} empty={empty} rows={events.map((e) => ({ key: e.id, cells: [
        <><Link href={`/admin/events/${e.id}`}>{e.title}</Link><SampleTag show={e.sample} /><span className={c.sub}>{e.type[0].toUpperCase() + e.type.slice(1)}</span></>,
        formatDateTime(e.startsAt),
        <span key="p" className={c.status} data-tone={e.published ? "done" : undefined}>{e.published ? "Published" : "Hidden"}</span>,
        <Link key="r" href={`/admin/events/${e.id}/registrations`} aria-label={`${e.registered} registered for ${e.title}`}>{e.registered}{e.capacity ? ` of ${e.capacity}` : ""}</Link>,
      ] }))} />
    </section>
  );
  return (
    <>
      <PageHead title="Events" text="Events the club runs. Dates and times are in Dhaka time." done={one((await searchParams).done)}>
        <Link className="button small" href="/admin/events/new">Add event</Link>
      </PageHead>
      {table("Upcoming", list.filter((e) => e.startsAt >= now).reverse(), "No upcoming events. Add one to open registration.")}
      {table("Past", list.filter((e) => e.startsAt < now), "Past events appear here, ready for results, photos and a recap.")}
    </>
  );
}

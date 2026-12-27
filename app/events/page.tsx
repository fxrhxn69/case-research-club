import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { event, getDb } from "@/db";
import { isPast } from "@/components/public/event-rules";
import { EventList, type EventRow } from "@/components/public/event-list";

export const metadata: Metadata = { title: "Events", description: "Competitions, workshops and talks run by Case Research Club." };

const part = (d: Date, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dhaka", ...o }).format(d);

export default async function Events() {
  const rows = await (await getDb()).select({
    slug: event.slug, title: event.title, type: event.type, summary: event.summary, venue: event.venue, sample: event.sample,
    startsAt: event.startsAt, endsAt: event.endsAt, closesAt: event.registrationClosesAt,
  }).from(event).where(eq(event.published, true)).orderBy(event.startsAt);
  const now = Date.now();
  const events: EventRow[] = rows.map(({ startsAt, endsAt, closesAt, ...e }) => ({
    ...e,
    past: isPast({ startsAt, endsAt }, now),
    iso: startsAt.toISOString(),
    day: part(startsAt, { day: "numeric" }),
    month: part(startsAt, { month: "short" }),
    year: part(startsAt, { year: "numeric" }),
    time: part(startsAt, { weekday: "long", hour: "numeric", minute: "2-digit", hour12: true }),
    closes: closesAt && closesAt.getTime() > now && !isPast({ startsAt, endsAt }, now) ? part(closesAt, { day: "numeric", month: "long" }) : null,
  }));
  return (
    <div className="wrap page">
      <div className="page-head">
        <h1>Events</h1>
        <p className="lead">Competitions, workshops and talks run by the club. You do not need an account to register.</p>
      </div>
      <EventList events={events} />
    </div>
  );
}

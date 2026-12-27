import { and, asc, eq, gte, ne, sql } from "drizzle-orm";
import Link from "next/link";
import { admin as c, PageHead, SampleTag, Table } from "@/components/admin/ui";
import { event, eventRegistration, getDb } from "@/db";
import { pendingCounts } from "@/lib/admin/queries";
import { formatDateTime } from "@/lib/format";
import { requirePage } from "@/lib/session";

export default async function Overview() {
  await requirePage("admin", "/admin");
  const db = await getDb();
  const [n, upcoming] = await Promise.all([
    pendingCounts(),
    db.select({ id: event.id, title: event.title, startsAt: event.startsAt, capacity: event.capacity, published: event.published, sample: event.sample, registered: sql<number>`coalesce(sum(case when ${eventRegistration.id} is null then 0 else 1 + jsonb_array_length(${eventRegistration.teammates}) end), 0)::int` })
      .from(event).leftJoin(eventRegistration, and(eq(eventRegistration.eventId, event.id), ne(eventRegistration.status, "cancelled")))
      .where(gte(event.startsAt, new Date())).groupBy(event.id).orderBy(asc(event.startsAt)).limit(5),
  ]);
  const waiting = [
    { n: n.applications, label: "Membership applications", text: "Approve or reject", href: "/admin/members" },
    { n: n.studies, label: "Case studies to review", text: "Publish or ask for changes", href: "/admin/case-studies" },
    { n: n.cases, label: "Casebank cases to review", text: "Check source and permission", href: "/admin/casebank?status=submitted" },
    { n: n.resources, label: "Resources to review", text: "Check source and permission", href: "/admin/casebank?view=resources&status=submitted" },
    { n: n.enquiries, label: "New enquiries", text: "Assign and reply", href: "/admin/enquiries" },
    { n: n.flagged, label: "Flagged AI answers", text: "Check against the sources", href: "/admin/ai" },
  ].sort((a, b) => Number(b.n > 0) - Number(a.n > 0));
  const total = waiting.reduce((s, w) => s + w.n, 0);
  return (
    <>
      <PageHead title="Overview" text={total ? `${total} ${total === 1 ? "item needs" : "items need"} an executive.` : "Nothing is waiting for you."} />
      <ul className={c.waiting}>
        {waiting.map((w) => (
          <li key={w.label} data-some={w.n > 0}><Link href={w.href}><b>{w.n}</b><strong>{w.label}</strong><span>{w.text}</span></Link></li>
        ))}
      </ul>
      <section className={c.block}>
        <div className={c.head}><h2>Next events</h2><Link className={c.small} href="/admin/events/new">Add event</Link></div>
        <Table caption="Next events" head={["Event", "Starts", "Registered"]} empty="No upcoming events. Add one and it will appear here."
          rows={upcoming.map((e) => ({ key: e.id, cells: [
            <><Link href={`/admin/events/${e.id}`}>{e.title}</Link><SampleTag show={e.sample} />{!e.published && <span className={c.sub}>Not published</span>}</>,
            formatDateTime(e.startsAt),
            <Link key="r" href={`/admin/events/${e.id}/registrations`}>{e.registered}{e.capacity ? ` of ${e.capacity}` : ""}</Link>,
          ] }))} />
      </section>
    </>
  );
}

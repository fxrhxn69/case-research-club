import { and, asc, eq, ilike, or } from "drizzle-orm";
import { notFound } from "next/navigation";
import { InlineForm } from "@/components/admin/forms";
import { admin as c, PageHead, Search, Table, Tabs } from "@/components/admin/ui";
import { event, eventRegistration as r, getDb } from "@/db";
import { setRegistrationStatus } from "@/lib/admin/actions/events";
import { contains, one, type Search as Params } from "@/lib/admin/queries";
import { formatShortDate } from "@/lib/format";
import { requirePage } from "@/lib/session";

export const metadata = { title: "Registrations" };
const statuses = [{ value: "received", label: "Received" }, { value: "confirmed", label: "Confirmed" }, { value: "cancelled", label: "Cancelled" }] as const;
export default async function Registrations({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Params }) {
  const { id } = await params;
  const base = `/admin/events/${id}/registrations`;
  await requirePage("admin", base);
  const search = await searchParams;
  const q = one(search.q).trim().slice(0, 100);
  const status = statuses.find((s) => s.value === one(search.status))?.value;
  const db = await getDb();
  const [e] = await db.select({ title: event.title, capacity: event.capacity }).from(event).where(eq(event.id, id));
  if (!e) notFound();
  const [list, all] = await Promise.all([
    db.select().from(r).where(and(eq(r.eventId, id), status && eq(r.status, status),
      q ? or(ilike(r.name, contains(q)), ilike(r.email, contains(q)), ilike(r.teamName, contains(q)), ilike(r.institution, contains(q))) : undefined)).orderBy(asc(r.createdAt)),
    db.select({ status: r.status, teammates: r.teammates }).from(r).where(eq(r.eventId, id)),
  ]);
  const n = (s: string) => all.filter((x) => x.status === s).length;
  const active = all.length - n("cancelled");
  const people = all.filter((x) => x.status !== "cancelled").reduce((sum, x) => sum + 1 + x.teammates.length, 0);
  const href = (s?: string) => `${base}${s ? `?status=${s}` : ""}`;
  return (
    <>
      <PageHead title="Registrations" text={`${e.title}. ${active} active ${active === 1 ? "entry" : "entries"}, ${people}${e.capacity ? ` of ${e.capacity}` : ""} places taken.`} back={{ href: `/admin/events/${id}`, label: "event" }}>
        {all.length > 0 && <a className={c.small} href={`${base}/export`} download>Download CSV</a>}
      </PageHead>
      <Tabs label="Filter by status" items={[{ href: href(), label: "All", count: all.length, current: !status }, ...statuses.map((s) => ({ href: href(s.value), label: s.label, count: n(s.value), current: status === s.value }))]}>
        <Search action={base} label="Name, email or team" value={q} keep={{ status: status ?? "" }} />
      </Tabs>
      <Table caption="Registrations" head={["Person", "Phone", "Team", "Registered", "Status"]}
        empty={all.length ? "No registrations match. Try another status or search." : "No one has registered yet. Registrations appear here as they arrive."}
        rows={list.map((x) => ({ key: x.id, cells: [
          <><strong>{x.name}</strong><span className={c.sub}>{x.email}</span><span className={c.sub}>{x.institution}</span></>, x.phone,
          x.teamName || x.teammates.length ? <>{x.teamName}{x.teammates.map((t) => <span key={t.email} className={c.sub}>{t.name}, {t.email}</span>)}</> : "Individual",
          formatShortDate(x.createdAt),
          <InlineForm key="s" action={setRegistrationStatus} hidden={{ id: x.id }} select={{ name: "status", label: `Status for ${x.name}`, value: x.status, options: [...statuses] }} />,
        ] }))} />
    </>
  );
}

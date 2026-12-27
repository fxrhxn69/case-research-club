import { and, desc, eq, ilike, or } from "drizzle-orm";
import Link from "next/link";
import { admin as c, PageHead, SampleTag, Search, Status, Table, Tabs } from "@/components/admin/ui";
import { caseEntry, getDb, resource, user } from "@/db";
import { contains, one, type Search as Params } from "@/lib/admin/queries";
import { formatShortDate } from "@/lib/format";
import { requirePage } from "@/lib/session";

export const metadata = { title: "Casebank" };
const statuses = [["submitted", "Waiting"], ["published", "Published"], ["rejected", "Rejected"]] as const;
export default async function Casebank({ searchParams }: { searchParams: Params }) {
  await requirePage("admin", "/admin/casebank");
  const params = await searchParams;
  const resources = one(params.view) === "resources";
  const status = statuses.find(([s]) => s === one(params.status))?.[0];
  const q = one(params.q).trim().slice(0, 100);
  const db = await getDb();
  const t = resources ? resource : caseEntry;
  const like = contains(q);
  const list = resources
    ? await db.select({ id: resource.id, title: resource.title, status: resource.status, permission: resource.permission, sample: resource.sample, a: resource.kind, b: resource.topic, by: user.name, at: resource.createdAt })
      .from(resource).leftJoin(user, eq(user.id, resource.submittedBy))
      .where(and(status && eq(resource.status, status), q ? or(ilike(resource.title, like), ilike(resource.topic, like)) : undefined)).orderBy(desc(resource.createdAt)).limit(300)
    : await db.select({ id: caseEntry.id, title: caseEntry.title, status: caseEntry.status, permission: caseEntry.permission, sample: caseEntry.sample, a: caseEntry.industry, b: caseEntry.caseType, by: user.name, at: caseEntry.createdAt })
      .from(caseEntry).leftJoin(user, eq(user.id, caseEntry.submittedBy))
      .where(and(status && eq(caseEntry.status, status), q ? or(ilike(caseEntry.title, like), ilike(caseEntry.organiser, like), ilike(caseEntry.competitionName, like)) : undefined)).orderBy(desc(caseEntry.createdAt)).limit(300);
  const counts = await Promise.all(statuses.map(([s]) => db.$count(t, eq(t.status, s))));
  const href = (s?: string) => { const p = new URLSearchParams(); if (resources) p.set("view", "resources"); if (s) p.set("status", s); return `/admin/casebank${p.size ? `?${p}` : ""}`; };
  const path = resources ? "resources" : "cases";
  return (
    <>
      <PageHead title="Casebank" text="Cases come from many competitions. Record the source of each one and whether the club may share it." done={one(params.done)}>
        <Link className="button small" href={`/admin/casebank/${path}/new`}>{resources ? "Add resource" : "Add case"}</Link>
      </PageHead>
      <Tabs label="Casebank" items={[{ href: "/admin/casebank", label: "Cases", current: !resources }, { href: "/admin/casebank?view=resources", label: "Resources and sessions", current: resources }]} />
      <Tabs label="Filter by status" items={[{ href: href(), label: "All", count: counts.reduce((a, b) => a + b, 0), current: !status }, ...statuses.map(([s, label], i) => ({ href: href(s), label, count: counts[i], current: status === s }))]}>
        <Search action="/admin/casebank" label={resources ? "Title or topic" : "Title, organiser or competition"} value={q} keep={{ view: resources ? "resources" : "", status: status ?? "" }} />
      </Tabs>
      <Table caption={resources ? "Resources" : "Cases"} head={[resources ? "Resource" : "Case", "Status", "Permission", "Added"]} empty={q || status ? "Nothing matches. Try another status or search." : "Nothing here yet. Add an entry, or wait for members to contribute."}
        rows={list.map((x) => ({ key: x.id, cells: [
          <><Link href={`/admin/casebank/${path}/${x.id}`}>{x.title}</Link><SampleTag show={x.sample} /><span className={c.sub}>{x.a}, {x.b}</span></>,
          <Status key="s" value={x.status} />,
          <>{x.permission === "cleared" ? "Cleared" : <strong>{x.permission === "denied" ? "Denied" : "Unclear"}</strong>}{x.status === "published" && x.permission !== "cleared" && <span className={c.sub}>Summary only</span>}</>,
          <>{formatShortDate(x.at)}{x.by && <span className={c.sub}>{x.by}</span>}</>,
        ] }))} />
    </>
  );
}

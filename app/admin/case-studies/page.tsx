import { and, desc, eq, inArray } from "drizzle-orm";
import Link from "next/link";
import { admin as c, PageHead, SampleTag, Status, Table, Tabs } from "@/components/admin/ui";
import { caseStudy as s, getDb } from "@/db";
import { one, type Search } from "@/lib/admin/queries";
import { formatShortDate } from "@/lib/format";
import { requirePage } from "@/lib/session";

export const metadata = { title: "Case studies" };
const statuses = [["submitted", "Waiting"], ["changes", "Changes requested"], ["published", "Published"]] as const;
export default async function CaseStudies({ searchParams }: { searchParams: Search }) {
  await requirePage("admin", "/admin/case-studies");
  const params = await searchParams;
  const status = statuses.find(([v]) => v === one(params.status))?.[0] ?? "submitted";
  const db = await getDb();
  const [list, ...counts] = await Promise.all([
    db.select({ id: s.id, title: s.title, topic: s.topic, author: s.authorName, status: s.status, sample: s.sample, updatedAt: s.updatedAt }).from(s)
      .where(and(inArray(s.status, ["submitted", "changes", "published"]), eq(s.status, status))).orderBy(desc(s.updatedAt)),
    ...statuses.map(([v]) => db.$count(s, eq(s.status, v))),
  ]);
  return (
    <>
      <PageHead title="Case studies" text="Written by members. Drafts stay private until the author sends them for review." done={one(params.done)} />
      <Tabs label="Filter by status" items={statuses.map(([v, label], i) => ({ href: `/admin/case-studies?status=${v}`, label, count: counts[i], current: v === status }))} />
      <Table caption="Case studies" head={["Case study", "Author", "Status", "Updated"]}
        empty={status === "submitted" ? "Nothing is waiting for review. Case studies appear here when members send them in." : "Nothing here yet."}
        rows={list.map((x) => ({ key: x.id, cells: [
          <><Link href={`/admin/case-studies/${x.id}`}>{x.title}</Link><SampleTag show={x.sample} /><span className={c.sub}>{x.topic}</span></>, x.author, <Status key="s" value={x.status} />, formatShortDate(x.updatedAt),
        ] }))} />
    </>
  );
}

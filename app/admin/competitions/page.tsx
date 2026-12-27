import { asc } from "drizzle-orm";
import Link from "next/link";
import { admin as c, PageHead, SampleTag, Table } from "@/components/admin/ui";
import { competition, getDb } from "@/db";
import { one, type Search } from "@/lib/admin/queries";
import { formatDateTime } from "@/lib/format";
import { requirePage } from "@/lib/session";

export const metadata = { title: "Competitions" };
export default async function Competitions({ searchParams }: { searchParams: Search }) {
  await requirePage("admin", "/admin/competitions");
  const list = await (await getDb()).select().from(competition).orderBy(asc(competition.deadline));
  const now = new Date();
  const table = (caption: string, items: typeof list, empty: string) => (
    <section className={c.block}>
      <h2>{caption}</h2>
      <Table caption={caption} head={["Competition", "Deadline", "On the site", "Tags"]} empty={empty} rows={items.map((x) => ({ key: x.id, cells: [
        <><Link href={`/admin/competitions/${x.id}`}>{x.name}</Link><SampleTag show={x.sample} /><span className={c.sub}>{x.organiser}</span></>,
        formatDateTime(x.deadline), <span key="p" className={c.status} data-tone={x.published ? "done" : undefined}>{x.published ? "Published" : "Hidden"}</span>, x.tags.join(", ") || "None",
      ] }))} />
    </section>
  );
  return (
    <>
      <PageHead title="Competitions" text="Competitions run by others, shown on the calendar. Tags match each one to cases in the casebank." done={one((await searchParams).done)}>
        <Link className="button small" href="/admin/competitions/new">Add competition</Link>
      </PageHead>
      {table("Open", list.filter((x) => x.deadline >= now), "Nothing is open. Add a competition with a future deadline.")}
      {table("Closed", list.filter((x) => x.deadline < now).reverse(), "Competitions move here after their deadline.")}
    </>
  );
}

import { asc, desc, inArray } from "drizzle-orm";
import Link from "next/link";
import { EditForm } from "@/components/admin/forms";
import { admin as c, PageHead, SampleTag, Table } from "@/components/admin/ui";
import { achievement, getDb, partner, siteContent } from "@/db";
import { saveSiteText } from "@/lib/admin/actions/publishing";
import { one, type Search } from "@/lib/admin/queries";
import { requirePage } from "@/lib/session";

export const metadata = { title: "Site content" };
export default async function Content({ searchParams }: { searchParams: Search }) {
  await requirePage("admin", "/admin/content");
  const db = await getDb();
  const [achievements, partners, texts] = await Promise.all([
    db.select().from(achievement).orderBy(desc(achievement.year), asc(achievement.competition)), db.select().from(partner).orderBy(asc(partner.name)),
    db.select().from(siteContent).where(inArray(siteContent.key, ["about.history", "about.moderator"])),
  ]);
  const value = (key: string) => texts.find((t) => t.key === key)?.value ?? "";
  return (
    <>
      <PageHead title="Site content" text="Achievements, partners and the text on the About page." done={one((await searchParams).done)} />
      <section className={c.block}>
        <div className={c.head}><h2>Achievements</h2><Link className={c.small} href="/admin/content/achievements/new">Add achievement</Link></div>
        <Table caption="Achievements" head={["Competition", "Placement", "Year", "Team"]} empty="No achievements yet. Add a result to show it on the site." rows={achievements.map((a) => ({ key: a.id, cells: [
          <><Link href={`/admin/content/achievements/${a.id}`}>{a.competition}</Link><SampleTag show={a.sample} /></>, a.placement, a.year, a.team.join(", ") || "Not listed"] }))} />
      </section>
      <section className={c.block}>
        <div className={c.head}><h2>Partners</h2><Link className={c.small} href="/admin/content/partners/new">Add partner</Link></div>
        <Table caption="Partners" head={["Partner", "Website"]} empty="No partners yet. Add one only after they agree to be named." rows={partners.map((p) => ({ key: p.id, cells: [
          <><Link href={`/admin/content/partners/${p.id}`}>{p.name}</Link><SampleTag show={p.sample} /></>, p.url ?? "None"] }))} />
      </section>
      <EditForm action={saveSiteText} submit="Save text" groups={[{ title: "About page", text: "Leave a field empty to use the standard text.", fields: [
        { name: "history", label: "Club history", rows: 8, maxLength: 10000, value: value("about.history"), hint: "Leave a blank line between paragraphs" },
        { name: "moderator", label: "Faculty moderator", rows: 5, maxLength: 10000, value: value("about.moderator"), hint: "Name, position and a short introduction" },
      ] }]} />
    </>
  );
}

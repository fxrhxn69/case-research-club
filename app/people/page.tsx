import type { Metadata } from "next";
import Link from "next/link";
import { asc, desc } from "drizzle-orm";
import { committeeMember as c, getDb } from "@/db";
import { safeUrl } from "@/lib/format";
import { Committee, type Person } from "@/components/public/committee";
import shared from "@/components/public/public.module.css";

export const metadata: Metadata = { title: "People", description: "The executive committee, past committees and members of Case Research Club." };

export default async function People() {
  const rows = await (await getDb()).select({
    slug: c.slug, name: c.name, position: c.position, department: c.department, term: c.term, photo: c.photoUrl,
    linkedin: c.linkedin, bio: c.bio, sample: c.sample, isCurrent: c.isCurrent,
  }).from(c).orderBy(desc(c.isCurrent), desc(c.term), asc(c.sortOrder), asc(c.name));
  const people: Person[] = rows.map(({ isCurrent, ...p }) => ({ ...p, photo: safeUrl(p.photo), linkedin: safeUrl(p.linkedin) }));
  return (
    <div className="wrap page">
      <div className="page-head">
        <h1>People</h1>
        <div>
          <p className="lead">The students who run the club, and the members who chose to be listed.</p>
          <Link href="/people/members" className="text-link">Search the member directory</Link>
        </div>
      </div>
      {people.length ? <Committee people={people} terms={[...new Set(people.map((p) => p.term))]} hasCurrent={rows[0].isCurrent} />
        : <div className={`${shared.empty} notice`}><strong>The committee is not listed yet</strong>Executives appear here with their position and biography once the club adds them.</div>}
    </div>
  );
}

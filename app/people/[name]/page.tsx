import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, desc, eq, inArray } from "drizzle-orm";
import { cache } from "react";
import { caseStudy, committeeMember, getDb, user } from "@/db";
import { paragraphs, safeUrl } from "@/lib/format";
import { Portrait } from "@/components/public/portrait";
import shared from "@/components/public/public.module.css";
import css from "@/components/public/people.module.css";

type Props = { params: Promise<{ name: string }> };

/** A committee profile, or the profile of a member who chose to be listed. */
const find = cache(async (slug: string) => {
  const db = await getDb();
  const [c] = await db.select().from(committeeMember).where(eq(committeeMember.slug, slug));
  if (c) return {
    name: c.name, role: c.position, detail: [c.department, c.term], bio: c.bio, skills: [] as string[],
    photo: safeUrl(c.photoUrl), linkedin: safeUrl(c.linkedin), sample: c.sample, userId: c.userId, committee: true,
  };
  const [u] = await db.select({
    id: user.id, name: user.name, role: user.role, department: user.department, batch: user.batch, bio: user.bio, skills: user.skills, image: user.image, linkedin: user.linkedin,
  }).from(user).where(and(eq(user.slug, slug), eq(user.directoryVisible, true), inArray(user.role, ["member", "alumni", "admin"])));
  if (!u) return null;
  return {
    name: u.name, role: u.role === "alumni" ? "Alumni" : "Member", detail: [u.department, u.batch && `Batch ${u.batch}`], bio: u.bio, skills: u.skills,
    photo: safeUrl(u.image), linkedin: safeUrl(u.linkedin), sample: false, userId: u.id as string | null, committee: false,
  };
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await find((await params).name);
  return p ? { title: p.name, description: `${p.name}, ${p.role} at Case Research Club.` } : { title: "Person not found" };
}

export default async function Profile({ params }: Props) {
  const p = await find((await params).name);
  if (!p) notFound();
  const studies = p.userId ? await (await getDb()).select({ slug: caseStudy.slug, title: caseStudy.title }).from(caseStudy)
    .where(and(eq(caseStudy.authorId, p.userId), eq(caseStudy.status, "published"))).orderBy(desc(caseStudy.publishedAt)) : [];
  return (
    <article className="wrap page">
      <Link href={p.committee ? "/people" : "/people/members"} className="text-link">{p.committee ? "All people" : "Member directory"}</Link>
      <div className={css.profile}>
        <Portrait name={p.name} photo={p.photo} />
        <div className={css.profileText}>
          <div>
            <h1>{p.name}</h1>
            <p className={css.role}>{p.role}</p>
            <p>{p.detail.filter(Boolean).join(", ")}</p>
          </div>
          {p.sample && <p><span className={shared.tag}>Sample</span> This is a placeholder profile.</p>}
          {p.bio ? <div className={shared.prose}>{paragraphs(p.bio).map((x, i) => <p key={i}>{x}</p>)}</div> : <p>No biography yet.</p>}
          {p.skills.length > 0 && <div><h2>Skills</h2><ul className={css.skillList}>{p.skills.map((s) => <li key={s} className={shared.tag}>{s}</li>)}</ul></div>}
          {studies.length > 0 && (
            <div><h2>Case studies</h2><ul className={css.works}>{studies.map((s) => <li key={s.slug}><Link href={`/case-studies/${s.slug}`} className="text-link">{s.title}</Link></li>)}</ul></div>
          )}
          {p.linkedin && <a href={p.linkedin} className="text-link" target="_blank" rel="noopener noreferrer nofollow">LinkedIn profile (opens in a new tab)</a>}
        </div>
      </div>
    </article>
  );
}

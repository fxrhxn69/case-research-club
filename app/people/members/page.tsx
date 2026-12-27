import type { Metadata } from "next";
import Link from "next/link";
import { and, asc, eq, inArray } from "drizzle-orm";
import { getDb, user } from "@/db";
import { safeUrl } from "@/lib/format";
import { Directory } from "@/components/public/directory";
import shared from "@/components/public/public.module.css";

export const metadata: Metadata = { title: "Member directory", description: "Members and alumni of Case Research Club who chose to be listed." };

export default async function Members() {
  // Only these columns may leave the server. No email, and no internal user id.
  const rows = await (await getDb()).select({
    slug: user.slug, name: user.name, role: user.role, department: user.department, batch: user.batch, skills: user.skills, photo: user.image,
  }).from(user).where(and(eq(user.directoryVisible, true), inArray(user.role, ["member", "alumni", "admin"]))).orderBy(asc(user.name));
  const people = rows.map(({ role, ...p }, key) => ({ ...p, key, alumni: role === "alumni", photo: safeUrl(p.photo) }));
  return (
    <div className="wrap page">
      <div className="page-head">
        <div><Link href="/people" className="text-link">Executive committee</Link><h1>Member directory</h1></div>
        <p className="lead">Members and alumni who chose to be listed. You can find people by department, batch or skill.</p>
      </div>
      {people.length ? <Directory people={people} />
        : <div className={`${shared.empty} notice`}><strong>Nobody is listed yet</strong>Members appear here after they turn on their directory listing in <Link href="/dashboard/profile">their profile</Link>.</div>}
    </div>
  );
}

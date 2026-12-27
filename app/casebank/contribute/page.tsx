import { and, desc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import { ContributeForm } from "@/components/casebank/contribute-form";
import s from "@/components/casebank/ui.module.css";
import { caseEntry, getDb, resource } from "@/db";
import { caseFacets } from "@/lib/casebank/queries";
import { formatDate } from "@/lib/format";
import { requirePage } from "@/lib/session";

export const metadata: Metadata = { title: "Contribute" };
const label = { submitted: "Waiting for review", published: "Published", rejected: "Not accepted" };
export default async function Contribute() {
  const user = await requirePage("member", "/casebank/contribute");
  const db = await getDb();
  const [facets, cases, resources] = await Promise.all([
    caseFacets(),
    db.select({ id: caseEntry.id, title: caseEntry.title, status: caseEntry.status, at: caseEntry.createdAt }).from(caseEntry).where(and(eq(caseEntry.submittedBy, user.id))).orderBy(desc(caseEntry.createdAt)),
    db.select({ id: resource.id, title: resource.title, status: resource.status, at: resource.createdAt }).from(resource).where(eq(resource.submittedBy, user.id)).orderBy(desc(resource.createdAt)),
  ]);
  const mine = [...cases, ...resources].sort((a, b) => b.at.getTime() - a.at.getTime());
  return (
    <div className="wrap page">
      <div className="page-head"><h1>Contribute</h1><p className="lead">Add a case or resource that helped you. Tell us where it came from, so the club can share it properly.</p></div>
      <div className={s.detail}>
        <ContributeForm industries={facets.industries} types={facets.types} />
        <aside>
          <h2 className={s.h3}>Your contributions</h2>
          {mine.length ? <ul className={s.rounds}>{mine.map((m) => <li key={m.id}><strong>{m.title}</strong>{label[m.status]} · {formatDate(m.at)}</li>)}</ul> : <p className="hint">Nothing yet. What you send appears here with its review status.</p>}
        </aside>
      </div>
    </div>
  );
}

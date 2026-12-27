import type { Metadata } from "next";
import Link from "next/link";
import s from "@/components/casebank/ui.module.css";
import { Submit } from "@/components/submit";
import { studyStatus } from "@/lib/casebank/labels";
import { myStudies } from "@/lib/casebank/studies";
import { createStudy } from "@/lib/casebank/study-actions";
import { formatDateTime } from "@/lib/format";
import { requirePage } from "@/lib/session";

export const metadata: Metadata = { title: "Write a case study" };
const steps = [["Write", "Choose a business problem, look at the evidence and say what you would do. Your draft saves as you type."], ["Submit", "An executive reads it and publishes it or sends it back with a note."], ["Published", "It appears under your name for anyone to read."]];
export default async function Write() {
  const user = await requirePage("member", "/case-studies/write");
  const mine = await myStudies(user.id);
  return (
    <div className="wrap page">
      <div className="page-head">
        <h1>Write a case study</h1>
        <div><p className="lead">Turn something you noticed into a short article with one clear insight.</p><form action={createStudy} style={{ marginTop: "1.5rem" }}><Submit pendingText="Opening…">Start a new study</Submit></form></div>
      </div>
      <div className={s.sections}>
        <section>
          <h2 className={s.h2}>Your case studies</h2>
          {mine.length ? (
            <ul className={s.links}>{mine.map((x) => (
              <li key={x.id}><Link href={x.status === "published" ? `/case-studies/${x.slug}` : `/case-studies/write/${x.id}`}><strong>{x.title || "Untitled study"}</strong><span>{studyStatus[x.status]} · Updated {formatDateTime(x.updatedAt)}</span></Link></li>
            ))}</ul>
          ) : <p className="hint">You have not started one yet. Drafts are private to you until you submit them.</p>}
        </section>
        <section><h2 className={s.h2}>How it works</h2><ol className={s.facts4}>{steps.map(([t, d]) => <li key={t}><strong>{t}</strong>{d}</li>)}</ol></section>
      </div>
    </div>
  );
}

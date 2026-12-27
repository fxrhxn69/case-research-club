import { desc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import a from "@/components/casebank/ai.module.css";
import { PracticeForm } from "@/components/casebank/practice";
import s from "@/components/casebank/ui.module.css";
import { caseEntry, getDb, practiceAttempt } from "@/db";
import { aiEnabled } from "@/lib/ai/client";
import { MAX_ANSWER, MAX_DECK_BYTES, MIN_ANSWER } from "@/lib/ai/config";
import { getAllowance } from "@/lib/ai/usage";
import { difficultyLabel, param } from "@/lib/casebank/labels";
import { getCaseContent, practiceCases } from "@/lib/casebank/queries";
import { formatDateTime, paragraphs } from "@/lib/format";
import { requirePage } from "@/lib/session";

export const metadata: Metadata = { title: "Practice" };
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const Privacy = () => (
  <p className="hint" style={{ maxWidth: "70ch" }}>
    To give feedback, the site sends the case, your answer and any deck to Google&rsquo;s Gemini API. Google may review what it receives, so leave out names, contact details and anything confidential. Feedback is AI coaching for practice. It is not official judging.
  </p>
);
export default async function Practice({ searchParams }: Props) {
  const slug = param((await searchParams).case);
  const user = await requirePage("member", slug ? `/casebank/practice?case=${encodeURIComponent(slug)}` : "/casebank/practice");
  const enabled = aiEnabled();
  const { practice } = await getAllowance(user.id, user.role);
  const left = Math.max(0, practice.limit - practice.used);
  const off = !enabled && <p className="notice">AI feedback is not switched on yet. You can still write and save an attempt, then ask for feedback later.</p>;

  if (slug) {
    const c = await getCaseContent(slug);
    if (!c?.body) return <div className="wrap page"><div className={s.top}><h1>This case is not available for practice</h1><p className="lead">Its text is missing, or the club does not have permission to share it.</p><Link className="text-link" href="/casebank/practice">Choose another case</Link></div></div>;
    return (
      <div className="wrap page">
        <div className={s.top}><Link href="/casebank/practice" className="text-link">Choose another case</Link><h1>{c.title}</h1></div>
        <div className={a.work}>
          <section className={a.brief} tabIndex={0} aria-label="The case"><h2 className={s.h3}>The case</h2><div className={s.prose}>{paragraphs(c.body).map((p, i) => <p key={i}>{p}</p>)}</div></section>
          <div className={s.stack}>
            {off}
            <PracticeForm slug={c.slug} userId={user.id} min={MIN_ANSWER} max={MAX_ANSWER} deckMax={MAX_DECK_BYTES} enabled={enabled} left={left} />
            <Privacy />
          </div>
        </div>
      </div>
    );
  }

  const [cases, attempts] = await Promise.all([
    practiceCases(),
    (await getDb()).select({ id: practiceAttempt.id, at: practiceAttempt.createdAt, feedback: practiceAttempt.feedback, title: caseEntry.title }).from(practiceAttempt)
      .leftJoin(caseEntry, eq(caseEntry.id, practiceAttempt.caseId)).where(eq(practiceAttempt.userId, user.id)).orderBy(desc(practiceAttempt.createdAt)).limit(30),
  ]);
  return (
    <div className="wrap page">
      <div className="page-head"><h1>Practice</h1><p className="lead">Pick a case, write your answer and get coaching on structure, analysis, feasibility and presentation.{enabled && ` You have ${left} left this month.`}</p></div>
      <div className={s.sections}>
        {off}
        <section>
          <h2 className={s.h2}>Choose a case</h2>
          {cases.length ? (
            <ul className={s.rows}>
              {cases.map((c) => (
                <li key={c.id} className={s.row}>
                  <p className={s.kicker}><b>{c.industry}</b>{c.caseType}</p>
                  <div><h3 className={s.title}><Link href={`/casebank/practice?case=${c.slug}`}>{c.title}</Link></h3><p className={s.text}>{c.summary}</p><p className={s.facts}><span>{difficultyLabel[c.difficulty]}</span>{c.sample && <span>Sample</span>}</p></div>
                </li>
              ))}
            </ul>
          ) : <p className={s.empty}>No cases are ready for practice yet. A case appears here once its text is added and its permission is clear.</p>}
        </section>
        <section>
          <h2 className={s.h2}>Your attempts</h2>
          {attempts.length ? (
            <ul className={s.links}>{attempts.map((t) => <li key={t.id}><Link href={`/casebank/practice/${t.id}`}><strong>{t.title ?? "Case no longer listed"}</strong><span>{formatDateTime(t.at)} · {t.feedback ? "Feedback ready" : "No feedback yet"}</span></Link></li>)}</ul>
          ) : <p className="hint">Only you can see your attempts. They will be listed here.</p>}
        </section>
        <Privacy />
      </div>
    </div>
  );
}

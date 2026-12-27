import { and, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import a from "@/components/casebank/ai.module.css";
import { noteFor } from "@/components/casebank/practice-notes";
import { Retry, Scores } from "@/components/casebank/practice";
import s from "@/components/casebank/ui.module.css";
import { caseEntry, getDb, practiceAttempt } from "@/db";
import { aiEnabled } from "@/lib/ai/client";
import { getAllowance } from "@/lib/ai/usage";
import { param } from "@/lib/casebank/labels";
import { formatDateTime, paragraphs } from "@/lib/format";
import { requirePage } from "@/lib/session";

export const metadata: Metadata = { title: "Practice attempt" };
type Props = { params: Promise<{ attempt: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };
export default async function Attempt({ params, searchParams }: Props) {
  const { attempt } = await params;
  const user = await requirePage("member", `/casebank/practice/${encodeURIComponent(attempt)}`);
  // Someone else's attempt looks exactly like one that does not exist.
  const [row] = await (await getDb()).select({ id: practiceAttempt.id, answer: practiceAttempt.answer, feedback: practiceAttempt.feedback, at: practiceAttempt.createdAt, title: caseEntry.title, slug: caseEntry.slug, permission: caseEntry.permission, status: caseEntry.status })
    .from(practiceAttempt).leftJoin(caseEntry, eq(caseEntry.id, practiceAttempt.caseId)).where(and(eq(practiceAttempt.id, attempt), eq(practiceAttempt.userId, user.id)));
  if (!row) notFound();
  const f = row.feedback;
  const { practice } = await getAllowance(user.id, user.role);
  const available = row.permission === "cleared" && row.status === "published";
  const note = !f && noteFor(param((await searchParams).note));
  return (
    <div className="wrap page">
      <div className={s.top}>
        <Link href="/casebank/practice" className="text-link">All practice</Link>
        <h1>{row.title ?? "Practice attempt"}</h1>
        <p className="byline">{formatDateTime(row.at)} · Only you can see this</p>
      </div>
      <div className={s.sections}>
        {f ? (
          <>
            <section><h2 className={s.h2}>Your scores</h2><p className="hint" style={{ marginBottom: "1.5rem" }}>AI coaching for practice. It is not official judging, and it can be wrong.</p><Scores scores={f.scores} /></section>
            <section className={a.next}><h2>Practise this next</h2><p>{f.nextStep}</p></section>
            <div className={a.two}>
              <section><h2 className={s.h3}>What worked</h2><ul>{f.strengths.map((x, i) => <li key={i}>{x}</li>)}</ul></section>
              <section><h2 className={s.h3}>What to improve</h2><ul>{f.improvements.map((x, i) => <li key={i}>{x}</li>)}</ul></section>
            </div>
          </>
        ) : (
          <section className={s.stack}>
            <p className="notice">{note || (aiEnabled() ? "Your answer is saved. It has no feedback yet." : "Your answer is saved. AI feedback is not switched on yet.")}</p>
            {aiEnabled() && available && practice.used < practice.limit && <><Retry id={row.id} /><p className="hint">This sends the case and your answer to Google&rsquo;s Gemini API. A deck is not kept, so feedback covers the text only.</p></>}
          </section>
        )}
        <section><h2 className={s.h2}>Your answer</h2><div className={s.prose}>{paragraphs(row.answer).map((p, i) => <p key={i}>{p}</p>)}</div>
          {available && <div className={s.actions}><Link className="button outline" href={`/casebank/practice?case=${row.slug}`}>Try this case again</Link></div>}
        </section>
      </div>
    </div>
  );
}

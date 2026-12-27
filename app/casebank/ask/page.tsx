import { and, desc, eq, isNotNull } from "drizzle-orm";
import type { Metadata } from "next";
import { AnswerText, SourceList } from "@/components/casebank/answer";
import a from "@/components/casebank/ai.module.css";
import { Ask, Flag } from "@/components/casebank/ask";
import ui from "@/components/casebank/ui.module.css";
import { aiUsage, getDb } from "@/db";
import { aiEnabled } from "@/lib/ai/client";
import { MAX_QUESTION } from "@/lib/ai/config";
import { getAllowance } from "@/lib/ai/usage";
import { requirePage } from "@/lib/session";

export const metadata: Metadata = { title: "Ask the casebank" };
export default async function AskPage() {
  const user = await requirePage("member", "/casebank/ask");
  const [{ ask }, past] = await Promise.all([
    getAllowance(user.id, user.role),
    (await getDb()).select({ id: aiUsage.id, question: aiUsage.question, answer: aiUsage.answer, sources: aiUsage.sources, flagged: aiUsage.flagged }).from(aiUsage)
      .where(and(eq(aiUsage.userId, user.id), eq(aiUsage.kind, "ask"), isNotNull(aiUsage.answer))).orderBy(desc(aiUsage.createdAt)).limit(10),
  ]);
  return (
    <div className="wrap page">
      <div className="page-head"><h1>Ask the casebank</h1><p className="lead">Answers come only from the club&rsquo;s own cases, decks, guides and sessions, with a link to each one used.</p></div>
      {!aiEnabled() && <p className="notice" style={{ maxWidth: 800, marginBottom: "1.5rem" }}>AI answers are not switched on yet. You can still ask, and you will get the club material that matches.</p>}
      <Ask enabled={aiEnabled()} left={Math.max(0, ask.limit - ask.used)} max={MAX_QUESTION} />
      <p id="ask-note" className="hint" style={{ maxWidth: 800, marginTop: "1.5rem" }}>
        Your question and the matching club material are sent to Google&rsquo;s Gemini API to write the answer. Google may review what it receives, so leave out names, contact details and anything confidential. The club keeps your questions and answers so executives can check quality and usage.
      </p>
      {past.length > 0 && (
        <section className={a.history}>
          <h2 className={ui.h2}>Your recent questions</h2>
          {past.map((p) => (
            <details key={p.id}>
              <summary>{p.question}</summary>
              <div><AnswerText text={p.answer!} sources={p.sources} id={p.id} /><SourceList sources={p.sources} id={p.id} /><Flag id={p.id} initial={p.flagged} /></div>
            </details>
          ))}
        </section>
      )}
    </div>
  );
}

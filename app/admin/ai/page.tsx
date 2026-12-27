import { desc, eq, gte, sql } from "drizzle-orm";
import { ButtonForm } from "@/components/admin/forms";
import { admin as c, PageHead, Table } from "@/components/admin/ui";
import { aiUsage as a, getDb, user } from "@/db";
import { clearFlag } from "@/lib/admin/actions/publishing";
import { startOfDhakaMonth } from "@/lib/admin/dhaka";
import { formatDate, formatDateTime } from "@/lib/format";
import { requirePage } from "@/lib/session";

export const metadata = { title: "AI usage" };
const n = new Intl.NumberFormat("en-GB");
export default async function AiUsage() {
  await requirePage("admin", "/admin/ai");
  const start = startOfDhakaMonth();
  const db = await getDb();
  const [people, flagged] = await Promise.all([
    db.select({
      id: user.id, name: user.name, email: user.email, ask: sql<number>`(count(*) filter (where ${a.kind} = 'ask'))::int`, practice: sql<number>`(count(*) filter (where ${a.kind} = 'practice'))::int`,
      input: sql<number>`sum(${a.inputTokens})`.mapWith(Number), output: sql<number>`sum(${a.outputTokens})`.mapWith(Number),
    }).from(a).innerJoin(user, eq(user.id, a.userId)).where(gte(a.createdAt, start)).groupBy(user.id).orderBy(desc(sql`sum(${a.inputTokens} + ${a.outputTokens})`)),
    db.select({ id: a.id, question: a.question, answer: a.answer, sources: a.sources, at: a.createdAt, name: user.name }).from(a).innerJoin(user, eq(user.id, a.userId))
      .where(eq(a.flagged, true)).orderBy(desc(a.createdAt)).limit(100),
  ]);
  const sum = (k: "ask" | "practice" | "input" | "output") => n.format(people.reduce((t, p) => t + p[k], 0));
  return (
    <>
      <PageHead title="AI usage" text={`Since ${formatDate(start)}. Each person's allowance starts again on the first of the month, Dhaka time.`} />
      <dl className={c.totals}>
        <div><dt>Questions asked</dt><dd>{sum("ask")}</dd></div><div><dt>Practice reviews</dt><dd>{sum("practice")}</dd></div>
        <div><dt>Input tokens</dt><dd>{sum("input")}</dd></div><div><dt>Output tokens</dt><dd>{sum("output")}</dd></div>
      </dl>
      <section className={c.block}>
        <h2>Flagged answers</h2>
        <p className={c.quiet}>Someone reported these as wrong or unhelpful. Compare each one with its sources, correct the source if needed, then mark it as checked.</p>
        {flagged.length ? (
          <ul className={c.queue}>
            {flagged.map((f) => (
              <li key={f.id}>
                <div><h3>{f.question ?? "No question recorded"}</h3><p className={c.prose}>{f.answer ?? "No answer recorded"}</p></div>
                <div>
                  <dl className={c.facts}><div><dt>Asked by</dt><dd>{f.name}</dd></div><div><dt>On</dt><dd>{formatDateTime(f.at)}</dd></div></dl>
                  <p className={c.quiet}>Sources: {f.sources.map((s) => s.title).join(", ") || "none"}</p>
                  <ButtonForm action={clearFlag} hidden={{ id: f.id }}>Mark as checked</ButtonForm>
                </div>
              </li>
            ))}
          </ul>
        ) : <p className={c.empty}>No flagged answers.</p>}
      </section>
      <section className={c.block}>
        <h2>By person this month</h2>
        <Table caption="AI usage by person" head={["Person", "Questions", "Practice", "Input tokens", "Output tokens"]} empty="No one has used the AI tools this month."
          rows={people.map((p) => ({ key: p.id, cells: [<><strong>{p.name}</strong><span className={c.sub}>{p.email}</span></>, p.ask, p.practice, n.format(p.input), n.format(p.output)] }))} />
      </section>
    </>
  );
}

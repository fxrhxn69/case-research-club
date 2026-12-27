import type { Metadata } from "next";
import Link from "next/link";
import { Filters } from "@/components/casebank/filters";
import { CaseRows, Locked } from "@/components/casebank/rows";
import { Taster } from "@/components/casebank/taster";
import s from "@/components/casebank/ui.module.css";
import { Reveal } from "@/components/motion/reveal";
import { difficulties, difficultyLabel, param } from "@/lib/casebank/labels";
import { caseFacets, listCases, publicCounts, savedIds } from "@/lib/casebank/queries";
import { getUser, hasAccess } from "@/lib/session";

export const metadata: Metadata = { title: "Casebank", description: "Past competition cases, decks, guides and sessions from Case Research Club." };
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function Casebank({ searchParams }: Props) {
  const user = await getUser();
  if (!user) return <Preview />;
  const member = hasAccess(user, "member");
  const sp = await searchParams;
  const f = { q: param(sp.q), industry: param(sp.industry), type: param(sp.type), difficulty: param(sp.difficulty), year: param(sp.year, 4) };
  const [cases, facets, saved] = await Promise.all([listCases(f, member), caseFacets(), member ? savedIds(user.id, "case") : undefined]);
  const opts = (v: string[]) => v.map((x) => ({ value: x, label: x }));
  return (
    <div className="wrap page">
      <div className="page-head">
        <h1>Casebank</h1>
        <p className="lead">Cases from past competitions, written by their organisers, and practice cases from the club. {member ? "Search covers the full text." : "You can read titles and summaries."}</p>
      </div>
      <Filters search="Search cases" count={cases.length} noun={["case", "cases"]} fields={[
        { name: "industry", label: "Industry", any: "All industries", options: opts(facets.industries) },
        { name: "type", label: "Case type", any: "All types", options: opts(facets.types) },
        { name: "difficulty", label: "Difficulty", any: "Any level", options: difficulties.map((d) => ({ value: d, label: difficultyLabel[d] })) },
        { name: "year", label: "Year", any: "Any year", options: opts(facets.years) },
      ]} />
      {cases.length ? <CaseRows cases={cases} saved={saved} />
        : <p className={s.empty}>{Object.values(f).some(Boolean) ? "Nothing matches. Try fewer words or clear the filters." : "No cases have been published yet. They will appear here once an executive approves them."}</p>}
      {!member && <div style={{ marginTop: "3rem" }}><Locked title="Members read the full cases">Membership opens full cases, decks and recordings, questions answered from club material, and practice with feedback.</Locked></div>}
    </div>
  );
}

const inside = [
  ["Cases", "Read a brief from a past competition, with its organiser, year and source on record."],
  ["Decks and sessions", "See how a case was answered, and watch the session that explains the method."],
  ["Ask", "Put a question in your own words. Each answer links to the club material behind it."],
  ["Practice", "Write your own answer and get coaching on structure, analysis, feasibility and presentation."],
];
async function Preview() {
  const n = await publicCounts();
  const counts = [[n.cases, "case", "cases"], [n.decks, "deck", "decks"], [n.guides, "guide", "guides"], [n.sessions, "session", "sessions"]].filter(([x]) => x).map(([x, one, many]) => `${x} ${x === 1 ? one : many}`);
  return (
    <div className="wrap page">
      <div className="page-head">
        <h1>Practise on cases that were really set</h1>
        <div>
          <p className="lead">The casebank collects past competition cases, decks and sessions so you can prepare with more than guesswork.{counts.length > 0 && ` It holds ${counts.join(", ")} so far.`}</p>
          <Link href="/login?next=/casebank" className="button">Log in or sign up</Link>
        </div>
      </div>
      <div className={s.sections}>
        <Taster />
        <Reveal><section>
          <h2 className={s.h2}>What is inside</h2>
          <ul className={s.facts4}>{inside.map(([t, d]) => <li key={t}><strong>{t}</strong>{d}</li>)}</ul>
        </section></Reveal>
        <section>
          <h2 className={s.h2}>Who can see what</h2>
          <dl className={s.meta}>
            <div><dt>Free account</dt><dd>Titles, summaries and beginner guides. Any email address works.</dd></div>
            <div><dt>Club member</dt><dd>Everything above, plus full cases, decks, recordings, Ask and Practice.</dd></div>
          </dl>
          <div className={s.actions}><Link href="/join" className="text-link">How to become a member</Link></div>
        </section>
      </div>
    </div>
  );
}

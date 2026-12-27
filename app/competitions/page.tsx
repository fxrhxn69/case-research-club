import type { Metadata } from "next";
import Link from "next/link";
import { AnimatedList } from "@/components/casebank/animated-list";
import { Calendar, dhaka, monthKey } from "@/components/casebank/calendar";
import { Filters } from "@/components/casebank/filters";
import { Locked } from "@/components/casebank/rows";
import { SaveButton } from "@/components/casebank/save-button";
import s from "@/components/casebank/ui.module.css";
import { param } from "@/lib/casebank/labels";
import { allCompetitions, nextCompetitions, savedIds } from "@/lib/casebank/queries";
import { formatDate, formatShortDate } from "@/lib/format";
import { getUser } from "@/lib/session";

export const metadata: Metadata = { title: "Competitions", description: "Deadlines for upcoming case competitions." };
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const daysLeft = (d: Date) => {
  const n = Math.round((Date.parse(dayOf(d)) - Date.parse(dayOf(new Date()))) / 864e5);
  return d.getTime() < Date.now() ? "Closed" : n === 0 ? "Closes today" : n === 1 ? "1 day left" : `${n} days left`;
};
const dayOf = (d: Date) => { const x = dhaka(d); return new Date(Date.UTC(x.y, x.m, x.d)).toISOString(); };

export default async function Competitions({ searchParams }: Props) {
  const user = await getUser();
  const head = (
    <div className="page-head">
      <h1>Competitions</h1>
      <p className="lead">Case competitions run by other organisers, with the date each one closes. All dates are in Dhaka time.</p>
    </div>
  );
  if (!user) {
    const next = await nextCompetitions(3);
    return (
      <div className="wrap page">
        {head}
        <div className={s.sections}>
          <section>
            <h2 className={s.h2}>Closing next</h2>
            {next.length ? (
              <ul className={s.rows}>
                {next.map((c) => (
                  <li key={c.slug} className={s.row}>
                    <p className={s.kicker}><b>{formatShortDate(c.deadline)}</b>{daysLeft(c.deadline)}</p>
                    <div>
                      <h3 className={s.title}><Link href={`/competitions/${c.slug}`}>{c.name}</Link></h3>
                      <p className={s.facts}><span>{c.organiser}</span>{c.sample && <span>Sample</span>}</p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : <p className={s.empty}>No competitions are open right now. New ones appear here as soon as they are announced.</p>}
          </section>
          <Locked title="See the full calendar" signIn="/competitions">A free account shows every competition with eligibility, team size and rounds, and lets you save deadlines. Any email address works.</Locked>
        </div>
      </div>
    );
  }

  const sp = await searchParams;
  const q = param(sp.q).toLowerCase(), tag = param(sp.tag), show = param(sp.show), month = param(sp.month);
  const calendar = param(sp.view) === "month";
  const [all, saved] = await Promise.all([allCompetitions(), savedIds(user.id, "competition")]);
  const now = Date.now();
  const today = dhaka(new Date());
  const m = /^20\d\d-(0[1-9]|1[0-2])$/.test(month) ? { y: +month.slice(0, 4), m: +month.slice(5) - 1 } : today;
  const matching = all.filter((c) =>
    (!q || [c.name, c.organiser, c.summary, ...c.tags].some((t) => t.toLowerCase().includes(q))) && (!tag || c.tags.includes(tag)) && (show !== "saved" || saved.has(c.id)));
  const items = calendar
    ? matching.filter((c) => { const d = dhaka(c.deadline); return d.y === m.y && d.m === m.m; })
    : show === "past" ? matching.filter((c) => c.deadline.getTime() < now).reverse()
    : show === "saved" ? matching : matching.filter((c) => c.deadline.getTime() >= now);
  const link = (change: Record<string, string>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ q: param(sp.q), tag, show, view: calendar ? "month" : "", month: calendar ? month : "", ...change })) if (v) p.set(k, v);
    return `/competitions${p.size ? `?${p}` : ""}`;
  };
  const tags = [...new Set(all.flatMap((c) => c.tags))].sort();
  return (
    <div className="wrap page">
      {head}
      <Filters search="Search competitions" count={items.length} noun={["competition", "competitions"]} fields={[
        { name: "tag", label: "Topic", any: "All topics", options: tags.map((t) => ({ value: t, label: t })) },
        { name: "show", label: "Show", any: calendar ? "All" : "Open now", options: [{ value: "saved", label: "Saved" }, ...(calendar ? [] : [{ value: "past", label: "Closed" }])] },
      ]} />
      <nav className={s.switch} aria-label="View">
        <Link scroll={false} href={link({ view: "", month: "" })} aria-current={calendar ? undefined : "true"}>List</Link>
        <Link scroll={false} href={link({ view: "month", show: show === "past" ? "" : show })} aria-current={calendar ? "true" : undefined}>Month</Link>
      </nav>
      {calendar && <Calendar year={m.y} month={m.m} items={items} link={(k) => link({ month: k === monthKey(today.y, today.m) ? "" : k })} />}
      <div style={{ marginTop: "1.5rem" }}>
        {items.length ? (
          <AnimatedList className={s.rows} items={items.map((c) => ({ id: c.id, node: (
            <div className={s.row}>
              <p className={s.kicker}><b>{formatShortDate(c.deadline)}</b>{daysLeft(c.deadline)}</p>
              <div>
                <h2 className={s.title}><Link href={`/competitions/${c.slug}`}>{c.name}</Link></h2>
                <p className={s.text}>{c.summary}</p>
                <p className={s.facts}><span>{c.organiser}</span>{c.teamSize && <span>{c.teamSize}</span>}{c.tags.length > 0 && <span>{c.tags.join(", ")}</span>}
                  <span className={s.vh}>Closes {formatDate(c.deadline)}</span>{c.sample && <span>Sample</span>}</p>
              </div>
              <div className={s.side}><SaveButton kind="competition" id={c.id} title={c.name} saved={saved.has(c.id)} /></div>
            </div>
          ) }))} />
        ) : (
          <p className={s.empty}>{show === "saved" ? "You have no saved competitions here. Save one from the list to track its deadline."
            : calendar ? "Nothing closes this month. Try the next month or switch to the list." : q || tag ? "Nothing matches these filters. Clear them to see everything." : "No competitions are listed here yet. New ones appear as soon as they are announced."}</p>
        )}
      </div>
    </div>
  );
}

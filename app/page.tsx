import Link from "next/link";
import { and, asc, desc, eq, gt } from "drizzle-orm";
import { AskDemo } from "@/components/landing/ask-demo";
import { CanteenCase } from "@/components/landing/canteen-case";
import { InsightField } from "@/components/landing/insight-field";
import { Journey } from "@/components/landing/journey";
import { StudyRows } from "@/components/landing/study-rows";
import { Upcoming, type UpcomingItem } from "@/components/landing/upcoming";
import s from "@/components/landing/home.module.css";
import { caseStudy, committeeMember, competition, event, getDb } from "@/db";
import { formatDateTime, formatShortDate } from "@/lib/format";
import { getUser } from "@/lib/session";

const contacts = [
  ["Sponsor an event", "Reach our members and support a competition.", "/partners"],
  ["Work with us as a club", "Plan a joint session or competition.", "/contact"],
  ["Ask about membership", "Find out who can join and how.", "/join"],
];

/** Deadlines still ahead of us from both tables, nearest first. */
async function upcoming(): Promise<UpcomingItem[]> {
  const db = await getDb(), now = new Date();
  const [competitions, events] = await Promise.all([
    db.select({ slug: competition.slug, name: competition.name, teamSize: competition.teamSize, date: competition.deadline, sample: competition.sample })
      .from(competition).where(and(eq(competition.published, true), gt(competition.deadline, now))).orderBy(asc(competition.deadline)).limit(5),
    db.select({ slug: event.slug, title: event.title, startsAt: event.startsAt, closes: event.registrationClosesAt, sample: event.sample })
      .from(event).where(and(eq(event.published, true), gt(event.startsAt, now))).orderBy(asc(event.startsAt)).limit(5),
  ]);
  const at = (d: Date) => ({ iso: d.toISOString(), day: formatShortDate(d), full: `${formatDateTime(d)}, Dhaka time` });
  return [
    ...competitions.map((c) => ({
      key: `c-${c.slug}`, href: `/competitions/${c.slug}`, title: c.name, sample: c.sample, label: "Registration closes",
      detail: ["Registration closes", c.teamSize].filter(Boolean).join(". "), ...at(c.date),
    })),
    ...events.map((e) => {
      const open = e.closes && e.closes > now ? e.closes : null;
      const label = open ? "Registration closes" : "Starts";
      return { key: `e-${e.slug}`, href: `/events/${e.slug}`, title: e.title, sample: e.sample, label, detail: `${label}. Club event`, ...at(open ?? e.startsAt) };
    }),
  ].sort((a, b) => a.iso.localeCompare(b.iso)).slice(0, 5);
}

export default async function Home() {
  const db = await getDb();
  const [user, dates, studies, committee] = await Promise.all([
    getUser(),
    upcoming(),
    db.select({
      slug: caseStudy.slug, title: caseStudy.title, summary: caseStudy.summary, insight: caseStudy.insight,
      topic: caseStudy.topic, author: caseStudy.authorName, sample: caseStudy.sample,
    }).from(caseStudy).where(eq(caseStudy.status, "published")).orderBy(desc(caseStudy.publishedAt)).limit(4),
    db.select({ slug: committeeMember.slug, name: committeeMember.name, position: committeeMember.position, sample: committeeMember.sample })
      .from(committeeMember).where(eq(committeeMember.isCurrent, true)).orderBy(asc(committeeMember.sortOrder)).limit(6),
  ]);
  const join = user ? <Link href="/dashboard" className="button">Go to your dashboard</Link> : <Link href="/join" className="button">Join the club</Link>;

  return (
    <>
      <InsightField className={s.hero}>
        <div className={s.heroText}>
          <h1>Find the insight in the evidence.</h1>
          <div className={s.intro}>
            <p className="lead">
              Case Research Club is BUP&rsquo;s student community for case analysis, research and real-world problem solving.
            </p>
            <div className="actions">
              {join}
              <a href="#case" className="text-link">Try a one-minute case</a>
            </div>
          </div>
        </div>
      </InsightField>

      <CanteenCase />

      <section className="wrap section">
        <div className="section-head">
          <h2>Upcoming competitions and events</h2>
          <Link href="/competitions" className="text-link">See the calendar</Link>
        </div>
        {dates.length ? <Upcoming items={dates} /> : (
          <p className={s.empty}>New competitions and events will appear here with their deadlines. Until then, the casebank is a good place to practise.</p>
        )}
      </section>

      <section className="dark">
        <div className="wrap section split">
          <div>
            <h2>A casebank that answers back</h2>
            <p>
              Search past cases, decks and session recordings, or ask a question in your own words. Every answer links to the club
              material behind it.
            </p>
            <p>Members can also practise on a case and get feedback on their structure, analysis and recommendations.</p>
            <Link href="/casebank" className="button">See the casebank</Link>
          </div>
          <AskDemo />
        </div>
      </section>

      <section className="wrap section">
        <div className="section-head">
          <h2>Case studies by our members</h2>
          <Link href="/case-studies" className="text-link">Read all case studies</Link>
        </div>
        {studies.length ? <StudyRows studies={studies} /> : (
          <p className={s.empty}>Case studies written by members will appear here once an executive has reviewed them.</p>
        )}
      </section>

      <section className="wrap section split" style={{ paddingTop: 0 }}>
        <div>
          <h2>From first case to published author</h2>
          <p>What happens after you sign up, and what each step opens up.</p>
          <Link href="/join" className="text-link">See who can join</Link>
        </div>
        <Journey />
      </section>

      <section className="wrap section" style={{ paddingTop: 0 }}>
        <div className="section-head">
          <h2>The people who run it</h2>
          <Link href="/people" className="text-link">Meet everyone</Link>
        </div>
        {committee.length ? (
          <ul className={s.committee}>
            {committee.map((m) => (
              <li key={m.slug}>
                <Link href={`/people/${m.slug}`}>
                  <strong>{m.position}</strong>
                  <span>{m.name}{m.sample && " (sample)"}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : <p className={s.empty}>The executive committee will be listed here.</p>}
      </section>

      <section className="wrap section contact">
        <h2>Talk to the right person</h2>
        <ul>
          {contacts.map(([title, text, href]) => (
            <li key={title}><Link href={href}><strong>{title}</strong><span>{text}</span></Link></li>
          ))}
        </ul>
      </section>

      <InsightField className={s.closing} tail={false}>
        <div className={s.closingText}>
          <h2>Bring a question. Leave with an answer.</h2>
          <div className={s.closingBody}>
            <p className={s.lead}>Students can apply for membership. Organisations can sponsor an event or plan one with us.</p>
            <div className="actions">
              {join}
              <Link href="/partners" className="button outline">Partner with us</Link>
            </div>
          </div>
        </div>
      </InsightField>
    </>
  );
}

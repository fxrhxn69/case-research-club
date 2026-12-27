import Link from "next/link";
import type { CaseCard, ResourceCard } from "@/lib/casebank/queries";
import { difficultyLabel, kindLabel } from "@/lib/casebank/labels";
import { formatDate } from "@/lib/format";
import { AnimatedList } from "./animated-list";
import { SaveButton } from "./save-button";
import s from "./ui.module.css";

/** `saved` is passed only when the viewer may save items. */
export function CaseRows({ cases, saved }: { cases: CaseCard[]; saved?: Set<string> }) {
  return (
    <AnimatedList className={s.rows} items={cases.map((c) => ({ id: c.id, node: (
      <div className={s.row}>
        <p className={s.kicker}><b>{c.industry}</b>{c.caseType}</p>
        <div>
          <h2 className={s.title}><Link href={`/casebank/${c.slug}`}>{c.title}</Link></h2>
          <p className={s.text}>{c.summary}</p>
          <p className={s.facts}>
            <span>{difficultyLabel[c.difficulty]}</span>{c.year && <span>{c.year}</span>}{c.competitionName && <span>{c.competitionName}</span>}
            {c.permission !== "cleared" && <span>Summary only</span>}{c.sample && <span>Sample</span>}
          </p>
        </div>
        {saved && <div className={s.side}><SaveButton kind="case" id={c.id} title={c.title} saved={saved.has(c.id)} /></div>}
      </div>
    ) }))} />
  );
}
/** Saving is offered on items the viewer can open. */
export function ResourceRows({ items, saved, member }: { items: ResourceCard[]; saved: Set<string>; member: boolean }) {
  return (
    <AnimatedList className={s.rows} items={items.map((r) => ({ id: r.id, node: (
      <div className={s.row}>
        <p className={s.kicker}><b>{kindLabel[r.kind]}</b>{r.topic}</p>
        <div>
          <h2 className={s.title}><Link href={`/casebank/resources/${r.slug}`}>{r.title}</Link></h2>
          <p className={s.text}>{r.summary}</p>
          <p className={s.facts}>
            {r.heldAt && <span>{formatDate(r.heldAt)}</span>}{r.speaker && <span>{r.speaker}</span>}
            <span>{r.level === "beginner" ? "Open to everyone signed in" : "Members"}</span>
            {r.permission !== "cleared" && <span>Summary only</span>}{r.sample && <span>Sample</span>}
          </p>
        </div>
        {(member || r.level === "beginner") && <div className={s.side}><SaveButton kind="resource" id={r.id} title={r.title} saved={saved.has(r.id)} /></div>}
      </div>
    ) }))} />
  );
}
export function LinkList({ title, items, empty }: { title: string; items: { href: string; title: string; note: string }[]; empty?: string }) {
  if (!items.length && !empty) return null;
  return (
    <section>
      <h3 className={s.h3}>{title}</h3>
      {items.length ? <ul className={s.links}>{items.map((i) => <li key={i.href}><Link href={i.href}><strong>{i.title}</strong><span>{i.note}</span></Link></li>)}</ul> : <p className="hint">{empty}</p>}
    </section>
  );
}
export const caseLink = (c: CaseCard & { why?: string }) => ({ href: `/casebank/${c.slug}`, title: c.title, note: [c.why ?? `${c.industry}, ${c.caseType}`, c.year, c.sample && "Sample"].filter(Boolean).join(" · ") });
export const resourceLink = (r: ResourceCard) => ({ href: `/casebank/resources/${r.slug}`, title: r.title, note: [kindLabel[r.kind], r.topic, r.sample && "Sample"].filter(Boolean).join(" · ") });

/** Shown where the viewer needs a higher level of access. */
export function Locked({ title, children, signIn }: { title: string; children: React.ReactNode; signIn?: string }) {
  return (
    <section className={s.lock}>
      <h2>{title}</h2>
      <p>{children}</p>
      <div className={s.actions}>
        {signIn ? <><Link className="button" href={`/login?next=${encodeURIComponent(signIn)}`}>Log in or sign up</Link><Link className="text-link" href="/join">About membership</Link></>
          : <Link className="button" href="/join">Apply for membership</Link>}
      </div>
    </section>
  );
}
export function NoPermission({ sourceUrl }: { sourceUrl?: string | null }) {
  return (
    <section className={s.lock}>
      <h2>Summary only</h2>
      <p>The club does not have clear permission from the owner to share this in full, so nobody can open it here, including members. {sourceUrl ? "You can read it at the original source." : "The original source has not been recorded yet."}</p>
      {sourceUrl && <div className={s.actions}><a className="button outline" href={sourceUrl} rel="noopener noreferrer nofollow" target="_blank">Open the original source (new tab)</a></div>}
    </section>
  );
}

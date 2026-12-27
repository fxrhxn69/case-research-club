import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { caseLink, LinkList, Locked, resourceLink } from "@/components/casebank/rows";
import { SaveButton } from "@/components/casebank/save-button";
import s from "@/components/casebank/ui.module.css";
import { getCompetition, getPublicCompetition, matchCases, relatedResources, sameCompetitionCases, savedIds } from "@/lib/casebank/queries";
import { formatDate, formatDateTime, safeUrl } from "@/lib/format";
import { getUser, hasAccess } from "@/lib/session";

type Props = { params: Promise<{ name: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await getPublicCompetition((await params).name))?.name ?? "Competition" };
}
export default async function Competition({ params }: Props) {
  const { name: slug } = await params;
  const [basic, user] = await Promise.all([getPublicCompetition(slug), getUser()]);
  if (!basic) notFound();
  const closed = basic.deadline.getTime() < Date.now();
  const full = user ? await getCompetition(slug) : undefined;
  const saved = full && user ? await savedIds(user.id, "competition") : undefined;
  const official = safeUrl(full?.officialUrl);
  return (
    <div className="wrap page">
      <div className={s.top}>
        <Link href="/competitions" className="text-link">All competitions</Link>
        <h1>{basic.name}</h1>
        <p className="byline">{basic.organiser}{basic.sample && " · Sample"}</p>
        {full && <p className="lead" style={{ marginTop: "1rem" }}>{full.summary}</p>}
        {full && saved && (
          <div className={s.actions}>
            {official && <a className="button" href={official} target="_blank" rel="noopener noreferrer nofollow">Official page (new tab)</a>}
            <SaveButton kind="competition" id={full.id} title={full.name} saved={saved.has(full.id)} />
          </div>
        )}
      </div>
      <div className={s.sections}>
        <div className={s.detail}>
          <dl className={s.meta}>
            <div><dt>{closed ? "Closed" : "Closes"}</dt><dd>{formatDateTime(basic.deadline)}</dd></div>
            {!full && <div><dt>Organiser</dt><dd>{basic.organiser}</dd></div>}
            {full?.startsAt && <div><dt>Starts</dt><dd>{formatDate(full.startsAt)}</dd></div>}
            {full?.teamSize && <div><dt>Team size</dt><dd>{full.teamSize}</dd></div>}
            {full?.eligibility && <div><dt>Who can enter</dt><dd>{full.eligibility}</dd></div>}
            {!!full?.tags.length && <div><dt>Topics</dt><dd>{full.tags.join(", ")}</dd></div>}
          </dl>
          {!!full?.rounds.length && (
            <section>
              <h2 className={s.h3}>Rounds</h2>
              <ol className={s.rounds}>{full.rounds.map((r, i) => <li key={i}><strong>{r.title}</strong>{r.detail}</li>)}</ol>
            </section>
          )}
        </div>
        {!full ? <Locked title="Log in for the full details" signIn={`/competitions/${slug}`}>A free account shows eligibility, team size, rounds and the official link. Members also get a prep kit of past cases and sessions.</Locked>
          : hasAccess(user, "member") ? <PrepKit name={full.name} tags={full.tags} summary={full.summary} />
          : <Locked title="Prep kit for members">Club members see past cases from this competition, similar cases to practise on, and related decks and sessions.</Locked>}
      </div>
    </div>
  );
}

async function PrepKit({ name, tags, summary }: { name: string; tags: string[]; summary: string }) {
  const same = await sameCompetitionCases(name);
  const similar = await matchCases({ tags, text: summary, exclude: same.map((c) => c.id) });
  const items = await relatedResources([...same, ...similar].map((c) => c.id), tags);
  const of = (...kinds: string[]) => items.filter((r) => kinds.includes(r.kind)).map(resourceLink);
  return (
    <section>
      <h2 className={s.h2}>Prep kit</h2>
      <div className={s.kit}>
        <LinkList title="From this competition" items={same.map(caseLink)} empty="No past cases from this competition yet. If you have one, please contribute it." />
        <LinkList title="Similar cases" items={similar.map(caseLink)} empty="No similar cases yet." />
        <LinkList title="Decks" items={of("deck")} empty="No matching decks yet." />
        <LinkList title="Sessions" items={of("session")} empty="No matching sessions yet." />
        <LinkList title="Guides and templates" items={of("guide", "template")} />
      </div>
    </section>
  );
}

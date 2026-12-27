import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { caseLink, LinkList, Locked, NoPermission, resourceLink } from "@/components/casebank/rows";
import { SaveButton } from "@/components/casebank/save-button";
import s from "@/components/casebank/ui.module.css";
import { difficultyLabel } from "@/lib/casebank/labels";
import { getCase, getCaseContent, matchCases, relatedResources, savedIds } from "@/lib/casebank/queries";
import { paragraphs, safeUrl } from "@/lib/format";
import { getUser, hasAccess, requirePage } from "@/lib/session";

type Props = { params: Promise<{ case: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  // Titles are for signed-in users, and that includes the browser tab.
  return { title: (await getUser()) ? (await getCase((await params).case))?.title ?? "Case" : "Case" };
}
export default async function Case({ params }: Props) {
  const { case: slug } = await params;
  const user = await requirePage("registered", `/casebank/${encodeURIComponent(slug)}`);
  const c = await getCase(slug);
  if (!c) notFound();
  const member = hasAccess(user, "member");
  const cleared = c.permission === "cleared";
  const [content, similar, related, saved] = member ? await Promise.all([
    cleared ? getCaseContent(slug) : undefined,
    matchCases({ tags: [c.industry, c.caseType], text: `${c.title} ${c.summary}`, exclude: [c.id] }),
    relatedResources([c.id]),
    savedIds(user.id, "case"),
  ]) : [];
  const source = safeUrl(c.sourceUrl), file = safeUrl(content?.fileUrl);
  const of = (...kinds: string[]) => (related ?? []).filter((r) => kinds.includes(r.kind)).map(resourceLink);
  return (
    <article className="wrap page">
      <div className={s.top}>
        <Link href="/casebank" className="text-link">All cases</Link>
        <h1>{c.title}</h1>
        {c.sample && <p className="sample">Sample case about a fictional business</p>}
        <p className="lead" style={{ marginTop: ".75rem" }}>{c.summary}</p>
        {member && (
          <div className={s.actions}>
            {content?.body && <Link className="button" href={`/casebank/practice?case=${c.slug}`}>Practise this case</Link>}
            {file && <a className="button outline" href={file} target="_blank" rel="noopener noreferrer nofollow">Open the file (new tab)</a>}
            <SaveButton kind="case" id={c.id} title={c.title} saved={saved!.has(c.id)} />
          </div>
        )}
      </div>
      <div className={s.detail}>
        <div className={s.stack}>
          {!cleared ? <NoPermission sourceUrl={source} />
            : !member ? <Locked title="The full case is for members">Members can read the case, open decks and sessions about it, and practise an answer.</Locked>
            : content?.body ? <section><h2 className={s.h2}>The case</h2><div className={s.prose}>{paragraphs(content.body).map((p, i) => <p key={i}>{p}</p>)}</div></section>
            : !file && <p className="notice">The text of this case has not been added yet.</p>}
        </div>
        <aside className={s.stack}>
          <dl className={s.meta}>
            <div><dt>Industry</dt><dd>{c.industry}</dd></div>
            <div><dt>Case type</dt><dd>{c.caseType}</dd></div>
            <div><dt>Difficulty</dt><dd>{difficultyLabel[c.difficulty]}</dd></div>
            {c.competitionName && <div><dt>Competition</dt><dd>{c.competitionName}</dd></div>}
            {c.organiser && <div><dt>Organiser</dt><dd>{c.organiser}</dd></div>}
            {c.year && <div><dt>Year</dt><dd>{c.year}</dd></div>}
            {source && <div><dt>Source</dt><dd><a href={source} target="_blank" rel="noopener noreferrer nofollow">Original (new tab)</a></dd></div>}
          </dl>
          {member && <>
            <LinkList title="Decks" items={of("deck")} />
            <LinkList title="Sessions" items={of("session")} />
            <LinkList title="Guides" items={of("guide", "template")} />
            <LinkList title="Similar cases" items={similar!.map(caseLink)} empty="No similar cases yet." />
          </>}
        </aside>
      </div>
    </article>
  );
}

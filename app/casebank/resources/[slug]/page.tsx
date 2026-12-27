import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { LinkList, Locked, NoPermission } from "@/components/casebank/rows";
import { SaveButton } from "@/components/casebank/save-button";
import s from "@/components/casebank/ui.module.css";
import { kindLabel } from "@/lib/casebank/labels";
import { caseTitleById, getResource, getResourceContent, savedIds } from "@/lib/casebank/queries";
import { formatDate, paragraphs, safeUrl } from "@/lib/format";
import { getUser, hasAccess, requirePage } from "@/lib/session";

type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const user = await getUser();
  const r = user ? await getResource((await params).slug) : undefined;
  return { title: r && (hasAccess(user, "member") || r.level === "beginner" || r.kind === "session") ? r.title : "Resource" };
}
export default async function Resource({ params }: Props) {
  const { slug } = await params;
  const user = await requirePage("registered", `/casebank/resources/${encodeURIComponent(slug)}`);
  const r = await getResource(slug);
  if (!r) notFound();
  const open = hasAccess(user, "member") || r.level === "beginner";
  // Session titles are listed for everyone signed in. Other member resources are not shown at all.
  if (!open && r.kind !== "session") redirect("/join");
  const [content, about, saved] = await Promise.all([open ? getResourceContent(r.id) : undefined, r.caseId ? caseTitleById(r.caseId) : undefined, savedIds(user.id, "resource")]);
  const url = safeUrl(content?.url);
  const session = r.kind === "session";
  return (
    <article className="wrap page">
      <div className={s.top}>
        <Link href={session ? "/casebank/sessions" : "/casebank/resources"} className="text-link">{session ? "All sessions" : "All resources"}</Link>
        <h1>{r.title}</h1>
        <p className="byline">{[kindLabel[r.kind], r.topic, r.speaker, r.heldAt && formatDate(r.heldAt), r.sample && "Sample"].filter(Boolean).join(" · ")}</p>
        <p className="lead" style={{ marginTop: "1rem" }}>{r.summary}</p>
        {open && (
          <div className={s.actions}>
            {url && <a className="button" href={url} target="_blank" rel="noopener noreferrer nofollow">{session ? "Watch the recording" : "Open the file"} (new tab)</a>}
            <SaveButton kind="resource" id={r.id} title={r.title} saved={saved.has(r.id)} />
          </div>
        )}
      </div>
      <div className={s.detail}>
        {!open ? <Locked title="Recordings are for members">Members can watch the recording and read the notes.</Locked>
          : !content ? <NoPermission />
          : content.body ? <section><h2 className={s.h2}>{session ? "Notes" : r.kind === "deck" ? "Slide notes" : "Read"}</h2><div className={s.prose}>{paragraphs(content.body).map((p, i) => <p key={i}>{p}</p>)}</div></section>
          : <p className="notice">{url ? "This one has no notes. Open the file to read it." : "The content has not been added yet."}</p>}
        {about && <aside><LinkList title="About this case" items={[{ href: `/casebank/${about.slug}`, title: about.title, note: "Case" }]} /></aside>}
      </div>
    </article>
  );
}

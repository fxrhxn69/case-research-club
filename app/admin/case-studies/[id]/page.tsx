import { eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ConfirmForm, ReviewForm } from "@/components/admin/forms";
import { admin as c, PageHead, Status } from "@/components/admin/ui";
import { caseStudy, getDb } from "@/db";
import { deleteStudy, reviewStudy } from "@/lib/admin/actions/publishing";
import { paragraphs } from "@/lib/format";
import { requirePage } from "@/lib/session";

export const metadata = { title: "Review case study" };
export default async function ReviewStudy({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requirePage("admin", `/admin/case-studies/${id}`);
  const [s] = await (await getDb()).select().from(caseStudy).where(eq(caseStudy.id, id));
  if (!s || s.status === "draft") notFound(); // drafts are private to their author
  return (
    <>
      <PageHead title={s.title} back={{ href: "/admin/case-studies", label: "case studies" }}>
        {s.status === "published" && <Link className={c.small} href={`/case-studies/${s.slug}`}>View on site</Link>}
      </PageHead>
      <dl className={c.facts}>
        <div><dt>Author</dt><dd>{s.authorName}</dd></div><div><dt>Topic</dt><dd>{s.topic}</dd></div>
        <div><dt>Status</dt><dd><Status value={s.status} /></dd></div>
      </dl>
      <article className={c.block}>
        <h2>Summary</h2><p className={c.prose}>{s.summary}</p>
        <h2>Main insight</h2><p className={c.prose}>{s.insight}</p>
        {s.sections.map((x, i) => <section key={i} className={c.block}><h2>{x.heading}</h2>{paragraphs(x.body).map((t, n) => <p key={n} className={c.prose}>{t}</p>)}</section>)}
      </article>
      <section className={`${c.block} ${c.form}`}>
        <h2>{s.status === "submitted" ? "Your decision" : s.status === "published" ? "Take it off the site" : "Waiting for the author"}</h2>
        {s.status === "submitted" && <ReviewForm key="r" action={reviewStudy} hidden={{ id: s.id }} noteLabel="Note to the author" hint="Needed when you ask for changes. Only the author sees it."
          choices={[{ value: "publish", label: "Publish", solid: true }, { value: "changes", label: "Ask for changes" }]} />}
        {s.status === "published" && <ReviewForm key="u" action={reviewStudy} hidden={{ id: s.id }} noteLabel="Note to the author" hint="Say why it is coming down and what to change. The author can edit it and send it in again."
          choices={[{ value: "changes", label: "Unpublish and ask for changes" }]} />}
        {s.status === "changes" && <><p className={c.quiet}>It returns to the queue when the author sends it in again. Your note:</p><p className={c.prose}>{s.reviewNote}</p></>}
      </section>
      <div className={c.end}>
        <p className={c.quiet}>Delete only for a takedown or spam. The author loses their text.</p>
        <ConfirmForm action={deleteStudy} hidden={{ id: s.id }} trigger="Delete case study" title="Delete this case study?" text={`"${s.title}" by ${s.authorName} is removed for good, including the author's copy.`} confirm="Delete" />
      </div>
    </>
  );
}

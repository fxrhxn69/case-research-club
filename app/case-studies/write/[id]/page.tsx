import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { StudyArticle } from "@/components/casebank/study-article";
import { StudyEditor } from "@/components/casebank/study-editor";
import s from "@/components/casebank/ui.module.css";
import { myStudy } from "@/lib/casebank/studies";
import { requirePage } from "@/lib/session";

export const metadata: Metadata = { title: "Edit case study" };
export default async function Edit({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requirePage("member", `/case-studies/write/${encodeURIComponent(id)}`);
  const x = await myStudy(user.id, id);
  if (!x) notFound();
  if (x.status === "submitted" || x.status === "published") {
    return (
      <div className="wrap page article">
        <Link href="/case-studies/write" className="text-link">Your case studies</Link>
        <h1>{x.status === "submitted" ? "Waiting for review" : "Published"}</h1>
        <p className="notice" style={{ marginBottom: "3rem" }}>{x.status === "submitted" ? "An executive is reviewing this version, so it cannot be edited. If they ask for changes, you can edit it here again." : <>This study is public. <Link href={`/case-studies/${x.slug}`}>Read it on the site</Link>. Ask an executive if something needs correcting.</>}</p>
        <StudyArticle study={x} preview />
      </div>
    );
  }
  return (
    <div className="wrap page">
      <div className={s.top} style={{ marginBottom: "1rem" }}>
        <Link href="/case-studies/write" className="text-link">Your case studies</Link>
        <h1>Edit case study</h1>
        {x.status === "changes" && <div className="notice bad"><strong>An executive asked for changes</strong><p style={{ whiteSpace: "pre-line" }}>{x.reviewNote || "No note was left. Contact the executive committee if you are unsure what to change."}</p></div>}
      </div>
      <StudyEditor id={x.id} authorName={user.name} again={x.status === "changes"} initial={{ title: x.title, summary: x.summary, insight: x.insight, topic: x.topic, sections: x.sections }} />
    </div>
  );
}

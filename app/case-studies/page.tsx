import type { Metadata } from "next";
import Link from "next/link";
import s from "@/components/casebank/ui.module.css";
import { StudyList } from "@/components/study-list";
import { param } from "@/lib/casebank/labels";
import { publishedStudies } from "@/lib/casebank/studies";

export const metadata: Metadata = {
  title: "Case studies",
  description: "Original case studies researched and written by Case Research Club members.",
};
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function CaseStudies({ searchParams }: Props) {
  const topic = param((await searchParams).topic);
  const all = await publishedStudies();
  const topics = [...new Set(all.map((x) => x.topic))].sort();
  const studies = topic ? all.filter((x) => x.topic === topic) : all;
  return (
    <div className="wrap page">
      <div className="page-head">
        <h1>Case studies</h1>
        <div>
          <p className="lead">Original work, researched and written by our members and open for anyone to read.</p>
          <Link href="/case-studies/write" className="button">Write a case study</Link>
        </div>
      </div>
      {topics.length > 1 && (
        <nav className={s.topics} aria-label="Filter by topic">
          {["", ...topics].map((t) => <Link key={t} scroll={false} href={t ? `/case-studies?topic=${encodeURIComponent(t)}` : "/case-studies"} aria-current={t === topic ? "true" : undefined}>{t || "All topics"}</Link>)}
        </nav>
      )}
      {studies.length ? <StudyList studies={studies} />
        : <p className={s.empty}>{topic ? "No case studies on this topic yet." : "The first case studies are being written. They appear here once an executive has reviewed them."}</p>}
    </div>
  );
}

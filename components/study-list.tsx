import Link from "next/link";
import { AnimatedList } from "@/components/casebank/animated-list";
import { readingMinutes } from "@/components/casebank/study-article";

export type StudyRow = { slug: string; title: string; summary: string; topic: string; authorName: string; sections: { heading: string; body: string }[]; sample: boolean };
export function StudyList({ studies }: { studies: StudyRow[] }) {
  return (
    <AnimatedList className="studies" items={studies.map((s) => ({ id: s.slug, node: (
      <Link href={`/case-studies/${s.slug}`} className="study">
        <span className="study-topic">{s.topic}</span>
        <span className="study-main">
          <span className="study-title">{s.title}</span>
          <span className="study-summary">{s.summary}</span>
        </span>
        <span className="study-by">{s.authorName}<span className="dot"> · </span><br />{readingMinutes(s.sections)} min read{s.sample && <><span className="dot"> · </span><br /><span className="sample">Sample</span></>}</span>
      </Link>
    ) }))} />
  );
}

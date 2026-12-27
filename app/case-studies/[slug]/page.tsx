import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { StudyArticle } from "@/components/casebank/study-article";
import { publishedStudy } from "@/lib/casebank/studies";

type Props = { params: Promise<{ slug: string }> };
const find = cache(publishedStudy);
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const study = await find((await params).slug);
  return { title: study?.title, description: study?.summary };
}
export default async function Study({ params }: Props) {
  const study = await find((await params).slug);
  if (!study) notFound();
  return (
    <article className="wrap page article">
      <Link href="/case-studies" className="text-link">All case studies</Link>
      <StudyArticle study={study} />
    </article>
  );
}

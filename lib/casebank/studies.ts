import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { caseStudy as s, getDb } from "@/db";

const pub = { slug: s.slug, title: s.title, summary: s.summary, topic: s.topic, authorName: s.authorName, sections: s.sections, sample: s.sample };
export async function publishedStudies() {
  return (await getDb()).select(pub).from(s).where(eq(s.status, "published")).orderBy(desc(s.publishedAt), s.title);
}
export async function publishedStudy(slug: string) {
  return (await (await getDb()).select({ ...pub, insight: s.insight }).from(s).where(and(eq(s.slug, slug), eq(s.status, "published"))))[0];
}
export async function myStudies(userId: string) {
  return (await getDb()).select({ id: s.id, slug: s.slug, title: s.title, status: s.status, updatedAt: s.updatedAt }).from(s).where(eq(s.authorId, userId)).orderBy(desc(s.updatedAt));
}
export async function myStudy(userId: string, id: string) {
  return (await (await getDb()).select().from(s).where(and(eq(s.id, id), eq(s.authorId, userId))))[0];
}

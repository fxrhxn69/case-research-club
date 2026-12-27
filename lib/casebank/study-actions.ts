"use server";
import { and, eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { caseStudy as s, getDb } from "@/db";
import { requireAction } from "@/lib/session";
import { studyLimits as L, studyTopics } from "./labels";
import { newSlug } from "./queries";

export type StudyDraft = { title: string; summary: string; insight: string; topic: string; sections: { heading: string; body: string }[] };
export type StudyResult = { ok: boolean; message: string; errors?: Record<string, string> };

const max = (n: number) => z.string().max(n, `Keep this under ${n} characters.`).transform((v) => v.replaceAll("\0", ""));
const draft = z.object({
  title: max(L.title), summary: max(L.summary), insight: max(L.insight), topic: z.union([z.literal(""), z.enum(studyTopics)]),
  sections: z.array(z.object({ heading: max(L.heading), body: max(L.body) })).max(L.sections),
});
const min = (n: number, limit: number, message: string) => z.string().trim().min(n, message).max(limit, `Keep this under ${limit} characters.`);
const complete = z.object({
  title: min(5, L.title, "Give your study a title."), summary: min(30, L.summary, "Summarise the study in a sentence or two."),
  insight: min(20, L.insight, "State the one thing a reader should remember."), topic: z.enum(studyTopics, "Choose a topic."),
  sections: z.array(z.object({ heading: min(2, L.heading, "Give this section a heading."), body: min(50, L.body, "Write at least a short paragraph.") })).min(2, "Write at least two sections.").max(L.sections),
});
function problems(e: z.ZodError): StudyResult {
  const errors: Record<string, string> = {};
  for (const i of e.issues) errors[i.path.join(".")] ??= i.message;
  return { ok: false, message: "Please check the highlighted fields.", errors };
}
/** The status check sits in the update itself, so a submitted or published study cannot be changed by a late autosave. */
const editable = (id: string, userId: string) => and(eq(s.id, id), eq(s.authorId, userId), inArray(s.status, ["draft", "changes"]));
const locked: StudyResult = { ok: false, message: "This study can no longer be edited. Reload the page to see its status." };

export async function createStudy() {
  const u = await requireAction("member");
  const db = await getDb();
  // Reuse an untouched draft instead of collecting empty ones.
  const [blank] = await db.select({ id: s.id, sections: s.sections }).from(s).where(and(eq(s.authorId, u.id), eq(s.status, "draft"), eq(s.title, ""), eq(s.summary, ""), eq(s.insight, "")));
  const id = blank && blank.sections.every((x) => !x.body) ? blank.id : (await db.insert(s).values({
    slug: newSlug("", "study"), title: "", summary: "", insight: "", topic: "", authorId: u.id, authorName: u.name,
    sections: ["The situation", "What the evidence shows", "Recommendation"].map((heading) => ({ heading, body: "" })),
  }).returning({ id: s.id }))[0].id;
  redirect(`/case-studies/write/${id}`);
}
export async function saveStudy(id: string, input: StudyDraft): Promise<StudyResult> {
  const u = await requireAction("member");
  const r = draft.safeParse(input);
  if (!r.success) return problems(r.error);
  const rows = await (await getDb()).update(s).set({ ...r.data, updatedAt: new Date() }).where(editable(String(id), u.id)).returning({ id: s.id });
  return rows.length ? { ok: true, message: "Saved" } : locked;
}
export async function submitStudy(id: string, input: StudyDraft): Promise<StudyResult> {
  const u = await requireAction("member");
  const r = complete.safeParse(input);
  if (!r.success) return problems(r.error);
  const rows = await (await getDb()).update(s).set({ ...r.data, slug: newSlug(r.data.title, "study"), authorName: u.name, status: "submitted", updatedAt: new Date() })
    .where(editable(String(id), u.id)).returning({ id: s.id });
  if (!rows.length) return locked;
  revalidatePath("/case-studies/write", "layout");
  return { ok: true, message: "Submitted for review" };
}
export async function deleteStudy(id: string): Promise<StudyResult> {
  const u = await requireAction("member");
  const rows = await (await getDb()).delete(s).where(editable(String(id), u.id)).returning({ id: s.id });
  if (!rows.length) return locked;
  revalidatePath("/case-studies/write");
  redirect("/case-studies/write");
}

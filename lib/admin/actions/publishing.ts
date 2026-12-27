"use server";
import { and, eq, inArray, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { achievement, aiUsage, caseStudy, enquiry, getDb, partner, siteContent } from "@/db";
import { parseForm, type FormState } from "@/lib/form";
import { requireAction } from "@/lib/session";
import { checked, commaList, id, int, optional, optionalId, optionalUrl, text } from "../fields";

const done = (message: string): FormState => ({ ok: true, message });
const failed = (message: string): FormState => ({ ok: false, message });
function refresh(...paths: string[]) {
  for (const p of paths) revalidatePath(p);
  revalidatePath("/admin", "layout");
}
function refreshStudies() {
  revalidatePath("/case-studies", "layout");
  revalidatePath("/dashboard", "layout");
  refresh("/");
}

export async function reviewStudy(_: FormState, data: FormData): Promise<FormState> {
  await requireAction("admin");
  const p = parseForm(z.object({ id, decision: z.enum(["publish", "changes"], "Choose an action"), note: optional(2000) }), data);
  if ("state" in p) return p.state;
  const { decision, note } = p.data;
  const db = await getDb();
  if (decision === "changes" && !note) return { ok: false, message: "", errors: { note: "Tell the author what to change" } };
  const rows = decision === "publish"
    ? await db.update(caseStudy).set({ status: "published", reviewNote: null, publishedAt: sql`coalesce(${caseStudy.publishedAt}, now())` })
      .where(and(eq(caseStudy.id, p.data.id), eq(caseStudy.status, "submitted"))).returning({ id: caseStudy.id })
    : await db.update(caseStudy).set({ status: "changes", reviewNote: note })
      .where(and(eq(caseStudy.id, p.data.id), inArray(caseStudy.status, ["submitted", "published"]))).returning({ id: caseStudy.id });
  if (!rows.length) return failed("This case study is no longer waiting for review. Reload the page.");
  refreshStudies();
  return done(decision === "publish" ? "Published." : "Sent back. The author can see your note on their dashboard.");
}
export async function deleteStudy(_: FormState, data: FormData): Promise<FormState> {
  await requireAction("admin");
  const p = parseForm(z.object({ id }), data);
  if ("state" in p) return p.state;
  // Drafts stay private to their author, so they cannot be deleted from here.
  await (await getDb()).delete(caseStudy).where(and(eq(caseStudy.id, p.data.id), inArray(caseStudy.status, ["submitted", "changes", "published"])));
  refreshStudies();
  redirect("/admin/case-studies?done=deleted");
}

export async function saveEnquiry(_: FormState, data: FormData): Promise<FormState> {
  await requireAction("admin");
  const p = parseForm(z.object({ id, status: z.enum(["new", "in progress", "closed"], "Choose a status"), assignee: optional(120) }), data);
  if ("state" in p) return p.state;
  await (await getDb()).update(enquiry).set({ status: p.data.status, assignee: p.data.assignee }).where(eq(enquiry.id, p.data.id));
  refresh();
  return done("Saved.");
}

export async function saveSiteText(_: FormState, data: FormData): Promise<FormState> {
  await requireAction("admin");
  const p = parseForm(z.object({ history: optional(10_000), moderator: optional(10_000) }), data);
  if ("state" in p) return p.state;
  await (await getDb()).transaction(async (tx) => {
    for (const [key, value] of [["about.history", p.data.history], ["about.moderator", p.data.moderator]] as const) {
      if (value) await tx.insert(siteContent).values({ key, value }).onConflictDoUpdate({ target: siteContent.key, set: { value, updatedAt: new Date() } });
      else await tx.delete(siteContent).where(eq(siteContent.key, key));
    }
  });
  refresh("/about");
  return done("Saved.");
}

const achievementSchema = z.object({ id: optionalId, competition: text(200), placement: text(120), year: int(1980, 2100), team: commaList(20), description: optional(2000), sample: checked });
export async function saveAchievement(_: FormState, data: FormData): Promise<FormState> {
  await requireAction("admin");
  const p = parseForm(achievementSchema, data);
  if ("state" in p) return p.state;
  const { id: itemId, ...values } = p.data;
  const db = await getDb();
  if (itemId) await db.update(achievement).set(values).where(eq(achievement.id, itemId));
  else await db.insert(achievement).values(values);
  refresh("/", "/achievements", "/about");
  if (itemId) return done("Saved.");
  redirect("/admin/content?done=added");
}
export async function deleteAchievement(_: FormState, data: FormData): Promise<FormState> {
  await requireAction("admin");
  const p = parseForm(z.object({ id }), data);
  if ("state" in p) return p.state;
  await (await getDb()).delete(achievement).where(eq(achievement.id, p.data.id));
  refresh("/", "/achievements", "/about");
  redirect("/admin/content?done=deleted");
}

const partnerSchema = z.object({ id: optionalId, name: text(160), url: optionalUrl, logoUrl: optionalUrl, description: optional(1000), sample: checked });
export async function savePartner(_: FormState, data: FormData): Promise<FormState> {
  await requireAction("admin");
  const p = parseForm(partnerSchema, data);
  if ("state" in p) return p.state;
  const { id: itemId, ...values } = p.data;
  const db = await getDb();
  if (itemId) await db.update(partner).set(values).where(eq(partner.id, itemId));
  else await db.insert(partner).values(values);
  refresh("/", "/partners");
  if (itemId) return done("Saved.");
  redirect("/admin/content?done=added");
}
export async function deletePartner(_: FormState, data: FormData): Promise<FormState> {
  await requireAction("admin");
  const p = parseForm(z.object({ id }), data);
  if ("state" in p) return p.state;
  await (await getDb()).delete(partner).where(eq(partner.id, p.data.id));
  refresh("/", "/partners");
  redirect("/admin/content?done=deleted");
}

export async function clearFlag(_: FormState, data: FormData): Promise<FormState> {
  await requireAction("admin");
  const p = parseForm(z.object({ id }), data);
  if ("state" in p) return p.state;
  await (await getDb()).update(aiUsage).set({ flagged: false }).where(eq(aiUsage.id, p.data.id));
  refresh();
  return done("Checked.");
}

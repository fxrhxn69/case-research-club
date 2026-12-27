"use server";
import { and, count, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { aiUsage, caseEntry, competition, getDb, resource, savedItem } from "@/db";
import { parseForm, type FormState } from "@/lib/form";
import { hasAccess, requireAction } from "@/lib/session";
import { difficulties, kinds, withNote } from "./labels";
import { newSlug } from "./queries";

/** Saves or removes one item for the signed-in user. */
export async function setSaved(kind: "competition" | "case" | "resource", itemId: string, saved: boolean): Promise<{ ok: boolean }> {
  const u = await requireAction("registered");
  const input = z.object({ kind: z.enum(["competition", "case", "resource"]), itemId: z.string().min(1).max(64), saved: z.boolean() }).safeParse({ kind, itemId, saved });
  if (!input.success) return { ok: false };
  const db = await getDb();
  if (!saved) await db.delete(savedItem).where(and(eq(savedItem.userId, u.id), eq(savedItem.kind, kind), eq(savedItem.itemId, itemId)));
  else {
    const member = hasAccess(u, "member");
    const [found] = kind === "competition"
      ? await db.select({ id: competition.id }).from(competition).where(and(eq(competition.id, itemId), eq(competition.published, true)))
      : kind === "case"
        ? member ? await db.select({ id: caseEntry.id }).from(caseEntry).where(and(eq(caseEntry.id, itemId), eq(caseEntry.status, "published"))) : []
        : await db.select({ id: resource.id }).from(resource).where(and(eq(resource.id, itemId), eq(resource.status, "published"), member ? undefined : eq(resource.level, "beginner")));
    if (!found) return { ok: false };
    await db.insert(savedItem).values({ userId: u.id, kind, itemId }).onConflictDoNothing();
  }
  revalidatePath("/competitions", "layout");
  revalidatePath("/casebank", "layout");
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}

export async function flagAnswer(id: string, flagged: boolean): Promise<{ ok: boolean }> {
  const u = await requireAction("member");
  if (typeof id !== "string" || typeof flagged !== "boolean") return { ok: false };
  const rows = await (await getDb()).update(aiUsage).set({ flagged })
    .where(and(eq(aiUsage.id, id), eq(aiUsage.userId, u.id), eq(aiUsage.kind, "ask"))).returning({ id: aiUsage.id });
  return { ok: rows.length > 0 };
}

const text = (max: number, min = 0, message = "Please fill this in.") => z.string(message).trim().min(min, message).max(max, `Keep this under ${max.toLocaleString("en-GB")} characters.`);
const url = z.string().trim().max(500, "This link is too long.").refine((v) => !v || (/^https?:\/\//i.test(v) && URL.canParse(v)), "Enter a full link starting with https://").default("");
const shared = {
  title: text(160, 3, "Give it a title."),
  summary: text(400, 20, "Write at least one sentence."),
  body: text(60_000).default(""),
  source: text(500, 3, "Say where this comes from."),
  sourceUrl: url,
  basis: z.enum(["own", "organiser", "public", "unsure"], "Choose the option that fits best."),
  permissionDetails: text(1000).default(""),
};
const basisText = { own: "Contributor says they made it", organiser: "Contributor says the owner gave permission", public: "Contributor says it is published openly", unsure: "Contributor is not sure" };
const caseForm = z.object({
  ...shared, fileUrl: url, competitionName: text(160).default(""), organiser: text(160).default(""),
  year: z.string().trim().default("").refine((v) => !v || (/^\d{4}$/.test(v) && +v >= 1950 && +v <= new Date().getFullYear() + 1), "Enter a four-digit year."),
  industry: text(60, 2), caseType: text(60, 2), difficulty: z.enum(difficulties),
});
const resourceForm = z.object({
  ...shared, url, kind: z.enum(kinds), topic: text(60, 2), level: z.enum(["beginner", "member"]), speaker: text(120).default(""),
  heldAt: z.string().default("").refine((v) => !v || (/^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(Date.parse(v))), "Enter a valid date."),
});
const MAX_PENDING = 20;

/** Every contribution starts as submitted with permission "unclear". Only an admin can clear it, whatever the contributor claims. */
export async function contribute(_: FormState, form: FormData): Promise<FormState> {
  const u = await requireAction("member");
  const db = await getDb();
  const isCase = form.get("entry") !== "resource";
  const parsed = isCase ? parseForm(caseForm, form) : parseForm(resourceForm, form);
  if ("state" in parsed) return parsed.state;
  const d = parsed.data;
  const values = Object.fromEntries([...form].filter((e): e is [string, string] => typeof e[1] === "string" && !e[0].startsWith("$")));
  const stop = (message: string, errors?: Record<string, string>): FormState => ({ ok: false, message, errors, values });
  if (d.basis === "organiser" && !d.permissionDetails) return stop("Please check the highlighted fields.", { permissionDetails: "Say who gave permission, and when." });
  if (!d.body && !("fileUrl" in d ? d.fileUrl : d.url) && !d.sourceUrl) return stop("Please check the highlighted fields.", { body: "Add the text, a file link or a source link, so a reviewer has something to read." });

  const [[a], [b]] = await Promise.all([
    db.select({ n: count() }).from(caseEntry).where(and(eq(caseEntry.submittedBy, u.id), eq(caseEntry.status, "submitted"))),
    db.select({ n: count() }).from(resource).where(and(eq(resource.submittedBy, u.id), eq(resource.status, "submitted"))),
  ]);
  if (a.n + b.n >= MAX_PENDING) return stop("You have 20 items waiting for review. Please wait until some are reviewed.");

  const note = [`Source: ${d.source}`, d.sourceUrl && `Source link: ${d.sourceUrl}`, `Permission: ${basisText[d.basis]}`, d.permissionDetails && `Details: ${d.permissionDetails}`].filter((x): x is string => !!x);
  const base = { title: d.title, summary: d.summary, body: withNote(note, d.body), permission: "unclear" as const, status: "submitted" as const, submittedBy: u.id, slug: newSlug(d.title, isCase ? "case" : "resource") };
  if ("caseType" in d) {
    await db.insert(caseEntry).values({
      ...base, fileUrl: d.fileUrl || null, sourceUrl: d.sourceUrl || null, competitionName: d.competitionName || null, organiser: d.organiser || null,
      year: d.year ? Number(d.year) : null, industry: d.industry, caseType: d.caseType, difficulty: d.difficulty,
    });
  } else {
    await db.insert(resource).values({ ...base, url: d.url || null, kind: d.kind, topic: d.topic, level: d.level, speaker: d.speaker || null, heldAt: d.heldAt ? new Date(`${d.heldAt}T00:00:00+06:00`) : null });
  }
  revalidatePath("/casebank/contribute");
  return { ok: true, message: `Thank you. "${d.title}" is waiting for an executive to review it.` };
}

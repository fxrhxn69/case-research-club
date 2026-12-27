"use server";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { caseEntry, competition, getDb, resource, savedItem } from "@/db";
import { parseForm, type FormState } from "@/lib/form";
import { requireAction } from "@/lib/session";
import { cell, checked, commaList, dateTime, id, optional, optionalDateTime, optionalId, optionalInt, optionalUrl, rows, text } from "../fields";
import { uniqueSlug } from "../slug";

const gone: FormState = { ok: false, message: "This was deleted by someone else." };
function refresh(path: "/competitions" | "/casebank") {
  revalidatePath("/");
  revalidatePath(path, "layout");
  revalidatePath("/dashboard", "layout");
  revalidatePath("/admin", "layout");
}

const competitionSchema = z.object({
  id: optionalId, name: text(160), organiser: text(160), summary: text(600), deadline: dateTime, startsAt: optionalDateTime, teamSize: optional(80),
  eligibility: optional(2000), officialUrl: optionalUrl, tags: commaList(12), published: checked, sample: checked,
  rounds: rows(z.object({ title: cell(120, "Every round needs a name"), detail: cell(500, "Every round needs a short description") })),
});
export async function saveCompetition(_: FormState, data: FormData): Promise<FormState> {
  await requireAction("admin");
  const p = parseForm(competitionSchema, data);
  if ("state" in p) return p.state;
  const { id: itemId, ...values } = p.data;
  const db = await getDb();
  if (itemId) {
    if (!(await db.update(competition).set(values).where(eq(competition.id, itemId)).returning({ id: competition.id })).length) return gone;
    refresh("/competitions");
    return { ok: true, message: "Saved." };
  }
  await db.insert(competition).values({ ...values, slug: await uniqueSlug(competition, values.name) });
  refresh("/competitions");
  redirect("/admin/competitions?done=added");
}
export async function deleteCompetition(_: FormState, data: FormData): Promise<FormState> {
  await requireAction("admin");
  const p = parseForm(z.object({ id }), data);
  if ("state" in p) return p.state;
  await (await getDb()).transaction(async (tx) => {
    await tx.delete(savedItem).where(and(eq(savedItem.kind, "competition"), eq(savedItem.itemId, p.data.id)));
    await tx.delete(competition).where(eq(competition.id, p.data.id));
  });
  refresh("/competitions");
  redirect("/admin/competitions?done=deleted");
}

const permission = z.enum(["cleared", "unclear", "denied"], "Choose a permission status");
const status = z.enum(["submitted", "published", "rejected"], "Choose a status");
const caseSchema = z.object({
  id: optionalId, title: text(200), summary: text(1000), body: optional(60_000).transform((v) => v ?? ""), fileUrl: optionalUrl,
  competitionName: optional(160), organiser: optional(160), year: optionalInt(1980, 2100), industry: text(80), caseType: text(80),
  difficulty: z.enum(["beginner", "intermediate", "advanced"], "Choose a level"), sourceUrl: optionalUrl, permission, status, sample: checked,
});
export async function saveCase(_: FormState, data: FormData): Promise<FormState> {
  const admin = await requireAction("admin");
  const p = parseForm(caseSchema, data);
  if ("state" in p) return p.state;
  const { id: itemId, ...values } = p.data;
  const db = await getDb();
  if (itemId) {
    if (!(await db.update(caseEntry).set(values).where(eq(caseEntry.id, itemId)).returning({ id: caseEntry.id })).length) return gone;
    refresh("/casebank");
    const summaryOnly = values.status === "published" && values.permission !== "cleared";
    return { ok: true, message: summaryOnly ? "Saved. Only the summary and source link are shown." : "Saved." };
  }
  await db.insert(caseEntry).values({ ...values, slug: await uniqueSlug(caseEntry, values.title), submittedBy: admin.id });
  refresh("/casebank");
  redirect("/admin/casebank?done=added");
}
export async function deleteCase(_: FormState, data: FormData): Promise<FormState> {
  await requireAction("admin");
  const p = parseForm(z.object({ id }), data);
  if ("state" in p) return p.state;
  await (await getDb()).transaction(async (tx) => {
    await tx.delete(savedItem).where(and(eq(savedItem.kind, "case"), eq(savedItem.itemId, p.data.id)));
    await tx.delete(caseEntry).where(eq(caseEntry.id, p.data.id));
  });
  refresh("/casebank");
  redirect("/admin/casebank?done=deleted");
}

const resourceSchema = z.object({
  id: optionalId, kind: z.enum(["guide", "template", "deck", "session"], "Choose a type"), title: text(200), summary: text(1000),
  body: optional(60_000).transform((v) => v ?? ""), url: optionalUrl, topic: text(80), level: z.enum(["beginner", "member"], "Choose who can open it"),
  caseId: optionalId, heldAt: optionalDateTime, speaker: optional(160), permission, status, sample: checked,
});
export async function saveResource(_: FormState, data: FormData): Promise<FormState> {
  const admin = await requireAction("admin");
  const p = parseForm(resourceSchema, data);
  if ("state" in p) return p.state;
  const { id: itemId, ...values } = p.data;
  const db = await getDb();
  if (values.caseId && !(await db.$count(caseEntry, eq(caseEntry.id, values.caseId)))) return { ok: false, message: "The linked case no longer exists. Choose another.", values: Object.fromEntries([...data].filter((e): e is [string, string] => typeof e[1] === "string")) };
  if (itemId) {
    if (!(await db.update(resource).set(values).where(eq(resource.id, itemId)).returning({ id: resource.id })).length) return gone;
    refresh("/casebank");
    return { ok: true, message: "Saved." };
  }
  await db.insert(resource).values({ ...values, slug: await uniqueSlug(resource, values.title), submittedBy: admin.id });
  refresh("/casebank");
  redirect("/admin/casebank?view=resources&done=added");
}
export async function deleteResource(_: FormState, data: FormData): Promise<FormState> {
  await requireAction("admin");
  const p = parseForm(z.object({ id }), data);
  if ("state" in p) return p.state;
  await (await getDb()).transaction(async (tx) => {
    await tx.delete(savedItem).where(and(eq(savedItem.kind, "resource"), eq(savedItem.itemId, p.data.id)));
    await tx.delete(resource).where(eq(resource.id, p.data.id));
  });
  refresh("/casebank");
  redirect("/admin/casebank?view=resources&done=deleted");
}

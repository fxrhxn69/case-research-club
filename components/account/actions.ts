"use server";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb, savedItem, user } from "@/db";
import { checked, commaList, id, optional, optionalUrl, text } from "@/lib/admin/fields";
import { uniquePersonSlug } from "@/lib/admin/slug";
import { parseForm, type FormState } from "@/lib/form";
import { requireAction } from "@/lib/session";

const profile = z.object({
  name: text(120, "Enter your name"), department: optional(120), batch: optional(40), bio: optional(1000), skills: commaList(12),
  linkedin: optionalUrl.refine((v) => !v || /^https?:\/\/([a-z]+\.)?linkedin\.com\//i.test(v), "Use your LinkedIn address, such as https://www.linkedin.com/in/yourname"),
  directoryVisible: checked,
});
export async function saveProfile(_: FormState, data: FormData): Promise<FormState> {
  const me = await requireAction("registered");
  const p = parseForm(profile, data);
  if ("state" in p) return p.state;
  // The schema lists every column a person may change. Role and slug never come from the form.
  const slug = me.slug ?? (p.data.directoryVisible ? await uniquePersonSlug(p.data.name) : null);
  await (await getDb()).update(user).set({ ...p.data, slug, updatedAt: new Date() }).where(eq(user.id, me.id));
  revalidatePath("/dashboard", "layout");
  revalidatePath("/people", "layout");
  return { ok: true, message: p.data.directoryVisible ? "Saved. Your directory profile is on." : "Saved. You are not in the directory." };
}

export async function removeSaved(_: FormState, data: FormData): Promise<FormState> {
  const me = await requireAction("registered");
  const p = parseForm(z.object({ id }), data);
  if ("state" in p) return p.state;
  await (await getDb()).delete(savedItem).where(and(eq(savedItem.id, p.data.id), eq(savedItem.userId, me.id)));
  revalidatePath("/dashboard", "layout");
  return { ok: true, message: "" };
}

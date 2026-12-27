"use server";
import { and, asc, eq, inArray, max } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { committeeMember, getDb, membershipApplication, user } from "@/db";
import { sendEmail } from "@/lib/email";
import { parseForm, type FormState } from "@/lib/form";
import { requireAction } from "@/lib/session";
import { checked, id, optional, optionalId, optionalUrl, text } from "../fields";
import { isEnvAdmin } from "../queries";
import { uniquePersonSlug } from "../slug";

const done = (message: string): FormState => ({ ok: true, message });
const failed = (message: string): FormState => ({ ok: false, message });
function refreshPeople() {
  revalidatePath("/admin", "layout");
  revalidatePath("/dashboard", "layout");
  revalidatePath("/people", "layout");
}

export async function reviewApplication(_: FormState, data: FormData): Promise<FormState> {
  const admin = await requireAction("admin");
  const p = parseForm(z.object({ id, decision: z.enum(["approved", "rejected"], "Choose approve or reject"), note: optional(1000) }), data);
  if ("state" in p) return p.state;
  const { decision, note } = p.data;
  const db = await getDb();
  const person = await db.transaction(async (tx) => {
    // Only a pending application can be decided, so two executives cannot both act on it.
    const [a] = await tx.update(membershipApplication)
      .set({ status: decision, reviewNote: note, reviewedBy: admin.id, reviewedAt: new Date() })
      .where(and(eq(membershipApplication.id, p.data.id), eq(membershipApplication.status, "pending"))).returning();
    if (!a) return null;
    // Never lowers an admin who applied for membership.
    if (decision === "approved")
      await tx.update(user).set({ role: a.kind, updatedAt: new Date() }).where(and(eq(user.id, a.userId), inArray(user.role, ["registered", "member", "alumni"])));
    const [u] = await tx.select({ name: user.name, email: user.email }).from(user).where(eq(user.id, a.userId));
    return { ...u, kind: a.kind };
  });
  if (!person) return failed("This application has already been reviewed. Reload the page.");
  const site = process.env.BETTER_AUTH_URL ?? "";
  const sent = await sendEmail({
    to: person.email,
    subject: decision === "approved" ? "Your CRC membership is approved" : "Your CRC membership application",
    text: [
      `Hello ${person.name},`,
      decision === "approved"
        ? `Your application was approved. You now have ${person.kind === "alumni" ? "alumni" : "member"} access. Start here: ${site}/dashboard`
        : `Your application was not approved this time. You can see its status here: ${site}/dashboard`,
      note && `Note from the committee: ${note}`,
      "Case Research Club, BUP",
    ].filter(Boolean).join("\n\n"),
  }).catch(() => false);
  refreshPeople();
  const result = decision === "approved" ? "Approved." : "Rejected.";
  return done(sent ? `${result} ${person.name} has been emailed.` : `${result} The email could not be sent, so tell ${person.name} yourself.`);
}

export async function changeRole(_: FormState, data: FormData): Promise<FormState> {
  const admin = await requireAction("admin");
  const p = parseForm(z.object({ id, role: z.enum(["registered", "member", "alumni", "admin"], "Choose a role") }), data);
  if ("state" in p) return p.state;
  if (p.data.id === admin.id) return failed("You cannot change your own role. Ask another admin.");
  const db = await getDb();
  const [target] = await db.select({ email: user.email, name: user.name }).from(user).where(eq(user.id, p.data.id));
  if (!target) return failed("This account no longer exists.");
  if (isEnvAdmin(target.email)) return failed("This admin is set in ADMIN_EMAILS and can only be changed there.");
  await db.update(user).set({ role: p.data.role, updatedAt: new Date() }).where(eq(user.id, p.data.id));
  refreshPeople();
  return done("Role saved.");
}

const committeeSchema = z.object({
  id: optionalId, name: text(120), position: text(120), department: optional(120), term: text(40), bio: optional(2000),
  photoUrl: optionalUrl, linkedin: optionalUrl, isCurrent: checked, sample: checked,
});
export async function saveCommittee(_: FormState, data: FormData): Promise<FormState> {
  await requireAction("admin");
  const p = parseForm(committeeSchema, data);
  if ("state" in p) return p.state;
  const { id: memberId, ...values } = p.data;
  const db = await getDb();
  if (memberId) {
    const saved = await db.update(committeeMember).set(values).where(eq(committeeMember.id, memberId)).returning({ id: committeeMember.id });
    if (!saved.length) return failed("This person was removed by someone else.");
    refreshPeople();
    return done("Saved.");
  }
  const [last] = await db.select({ n: max(committeeMember.sortOrder) }).from(committeeMember).where(eq(committeeMember.term, values.term));
  await db.insert(committeeMember).values({ ...values, slug: await uniquePersonSlug(values.name), sortOrder: (last?.n ?? -1) + 1 });
  refreshPeople();
  redirect("/admin/members/committee?done=added");
}

export async function moveCommittee(_: FormState, data: FormData): Promise<FormState> {
  await requireAction("admin");
  const p = parseForm(z.object({ id, by: z.enum(["-1", "1"]) }), data);
  if ("state" in p) return p.state;
  await (await getDb()).transaction(async (tx) => {
    const [me] = await tx.select().from(committeeMember).where(eq(committeeMember.id, p.data.id));
    if (!me) return;
    const list = await tx.select({ id: committeeMember.id }).from(committeeMember)
      .where(and(eq(committeeMember.term, me.term), eq(committeeMember.isCurrent, me.isCurrent)))
      .orderBy(asc(committeeMember.sortOrder), asc(committeeMember.name)).for("update");
    const from = list.findIndex((m) => m.id === me.id);
    const to = from + Number(p.data.by);
    if (from < 0 || to < 0 || to >= list.length) return;
    [list[from], list[to]] = [list[to], list[from]];
    for (const [i, m] of list.entries()) await tx.update(committeeMember).set({ sortOrder: i }).where(eq(committeeMember.id, m.id));
  });
  refreshPeople();
  return done("");
}

export async function retireTerm(_: FormState, data: FormData): Promise<FormState> {
  await requireAction("admin");
  const p = parseForm(z.object({ term: text(40) }), data);
  if ("state" in p) return p.state;
  const rows = await (await getDb()).update(committeeMember).set({ isCurrent: false })
    .where(and(eq(committeeMember.term, p.data.term), eq(committeeMember.isCurrent, true))).returning({ id: committeeMember.id });
  refreshPeople();
  return rows.length ? done("Moved to past committees.") : failed("Nobody in this term is current.");
}

export async function deleteCommittee(_: FormState, data: FormData): Promise<FormState> {
  await requireAction("admin");
  const p = parseForm(z.object({ id }), data);
  if ("state" in p) return p.state;
  await (await getDb()).delete(committeeMember).where(eq(committeeMember.id, p.data.id));
  refreshPeople();
  redirect("/admin/members/committee?done=deleted");
}

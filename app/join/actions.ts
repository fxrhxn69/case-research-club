"use server";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb, membershipApplication, user } from "@/db";
import { parseForm, type FormState } from "@/lib/form";
import { requireAction, type CurrentUser } from "@/lib/session";
import { line, text, typed } from "@/components/public/input";

const schema = z.object({
  kind: z.enum(["member", "alumni"], "Choose member or alumni"),
  studentId: line("Enter your student ID", 40),
  department: line("Enter your department", 120),
  batch: line("Enter your batch", 40),
  reason: text("Tell us why you want to join", 1500),
});

export async function apply(_: FormState, data: FormData): Promise<FormState> {
  let me: CurrentUser;
  try { me = await requireAction("registered"); } catch {
    return { ok: false, message: "You are no longer logged in, so nothing was sent. Copy your answers, log in and try again.", values: typed(data) };
  }
  if (me.role !== "registered") return { ok: false, message: "Your account already has member access.", values: typed(data) };
  const parsed = parseForm(schema, data);
  if ("state" in parsed) return parsed.state;
  const refused = await (await getDb()).transaction(async (tx) => {
    // Locking the account row stops two quick submissions from both finding nothing pending.
    await tx.select({ id: user.id }).from(user).where(eq(user.id, me.id)).for("update");
    const [open] = await tx.select({ id: membershipApplication.id }).from(membershipApplication)
      .where(and(eq(membershipApplication.userId, me.id), eq(membershipApplication.status, "pending"))).limit(1);
    if (open) return true;
    await tx.insert(membershipApplication).values({ ...parsed.data, userId: me.id });
    return false;
  });
  revalidatePath("/join");
  if (refused) return { ok: false, message: "You already have an application waiting for review.", values: typed(data) };
  return { ok: true, message: "Application sent" };
}

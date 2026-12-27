"use server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { event, eventRegistration, getDb } from "@/db";
import { sendEmail } from "@/lib/email";
import { parseForm, type FormState } from "@/lib/form";
import { formatDateTime } from "@/lib/format";
import { getUser } from "@/lib/session";
import { allowPublicForm, tooMany } from "@/lib/throttle";
import { email, line, optional, trapped, typed } from "@/components/public/input";
import { registrationState } from "@/components/public/event-rules";

export type RegisterState = FormState & { done?: { title: string; when: string; team: string; people: number; email: string; emailed: boolean } };

const mateCount = z.coerce.number().int().min(0).max(49).catch(0);
const lead = z.object({
  slug: z.string().max(120),
  name: line("Enter your full name"),
  email,
  phone: z.string("Enter a phone number").trim().regex(/^\+?[\d\s()-]{7,20}$/, "Enter a phone number using digits"),
  institution: line("Enter your university or organisation", 160),
  teamName: optional(80),
});
const mate = z.object({ name: line("Enter this person's name"), email });

/** Open to visitors: no account is needed, so there is deliberately no requireAction here. */
export async function register(_: RegisterState, data: FormData): Promise<RegisterState> {
  const bot = trapped(data);
  if (bot) return bot;
  const values = typed(data);
  const check = "Please check the highlighted fields.";
  const fail = (message: string, errors?: Record<string, string>): RegisterState => ({ ok: false, message, errors, values });

  const parsed = parseForm(lead, data);
  const errors: Record<string, string> = "state" in parsed ? { ...parsed.state.errors } : {};
  const count = mateCount.parse(data.get("mates") ?? 0);
  const teammates: z.infer<typeof mate>[] = [];
  for (let i = 0; i < count; i++) {
    const r = mate.safeParse({ name: data.get(`mateName${i}`) ?? "", email: data.get(`mateEmail${i}`) ?? "" });
    if (r.success) teammates.push(r.data);
    else for (const issue of r.error.issues) errors[`${issue.path[0] === "name" ? "mateName" : "mateEmail"}${i}`] ??= issue.message;
  }
  if ("state" in parsed || Object.keys(errors).length) return fail(check, errors);
  const me = parsed.data;
  if (count && !me.teamName) return fail(check, { teamName: "Enter a team name" });
  const people = [me.email, ...teammates.map((t) => t.email)];
  const repeat = people.findIndex((e, i) => people.indexOf(e) !== i);
  if (repeat > 0) return fail(check, { [`mateEmail${repeat - 1}`]: "Each person needs their own email address" });

  if (!(await allowPublicForm("register", me.email))) return fail(tooMany);

  const user = await getUser();
  const result = await (await getDb()).transaction(async (tx) => {
    // Locking the event row makes simultaneous submissions wait their turn, so capacity and duplicates cannot be passed twice.
    const [e] = await tx.select().from(event).where(and(eq(event.slug, me.slug), eq(event.published, true))).for("update");
    if (!e) return { refused: fail("This event is no longer available.") };
    const existing = await tx.select({ email: eventRegistration.email, teammates: eventRegistration.teammates, status: eventRegistration.status })
      .from(eventRegistration).where(eq(eventRegistration.eventId, e.id));
    const active = existing.filter((r) => r.status !== "cancelled");
    const { state, left } = registrationState(e, active.reduce((n, r) => n + 1 + r.teammates.length, 0));
    if (state === "none") return { refused: fail("The club is not taking registrations for this event on the website.") };
    if (state === "closed") return { refused: fail("Registration for this event has closed.") };
    if (state === "full") return { refused: fail("Every place at this event has been taken.") };
    if (people.length < e.teamMin || people.length > e.teamMax) return {
      refused: fail(e.teamMax === 1 ? "This event takes individual entries only." : `A team needs ${e.teamMin} to ${e.teamMax} people, including you. You entered ${people.length}.`),
    };
    if (left !== null && people.length > left)
      return { refused: fail(`Only ${left} ${left === 1 ? "place is" : "places are"} left, and your entry has ${people.length} people.`) };
    const used = new Set(active.flatMap((r) => [r.email, ...r.teammates.map((t) => t.email)]));
    const clash: Record<string, string> = {};
    const already = "This email is already registered for this event. Contact the club to change an entry";
    // The database allows one row per email, cancelled entries included.
    if (used.has(me.email) || existing.some((r) => r.email === me.email)) clash.email = already;
    teammates.forEach((t, i) => { if (used.has(t.email)) clash[`mateEmail${i}`] = already; });
    if (Object.keys(clash).length) return { refused: fail(check, clash) };
    await tx.insert(eventRegistration).values({
      eventId: e.id, userId: user?.id, name: me.name, email: me.email, phone: me.phone, institution: me.institution,
      teamName: count ? me.teamName : null, teammates,
    });
    return { event: e };
  });
  if (result.refused) return result.refused;

  const { title, startsAt, venue } = result.event;
  const when = formatDateTime(startsAt);
  // Nothing typed by the visitor goes into this email: anyone can enter someone else's address.
  const emailed = await sendEmail({
    to: me.email, subject: `Registration received: ${title}`,
    text: `We received a registration for ${title} with this email address.\n\nStarts: ${when}\nVenue: ${venue ?? "To be confirmed"}\nPeople registered: ${people.length}\n\nIf this was not you, tell the club through the contact page on our website.\n\nCase Research Club`,
  }).catch(() => false);
  return { ok: true, message: "Registration received", done: { title, when, team: count ? me.teamName : "", people: people.length, email: me.email, emailed } };
}

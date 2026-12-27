"use server";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { event, eventRegistration, getDb } from "@/db";
import { parseForm, type FormState } from "@/lib/form";
import { requireAction } from "@/lib/session";
import { cell, checked, dateTime, id, int, optional, optionalDateTime, optionalId, optionalInt, optionalUrl, rows, text, urlCell } from "../fields";
import { uniqueSlug } from "../slug";

function refreshEvents() {
  revalidatePath("/");
  revalidatePath("/events", "layout");
  revalidatePath("/dashboard", "layout");
  revalidatePath("/admin", "layout");
}

const schema = z.object({
  id: optionalId, title: text(160), type: z.enum(["competition", "workshop", "talk", "social"], "Choose a type"), summary: text(400),
  body: optional(20_000).transform((v) => v ?? ""), startsAt: dateTime, endsAt: optionalDateTime, venue: optional(200), coverUrl: optionalUrl,
  capacity: optionalInt(1, 100_000), teamMin: int(1, 50), teamMax: int(1, 50), registrationClosesAt: optionalDateTime,
  schedule: rows(z.object({ time: cell(40, "Every schedule row needs a time"), title: cell(200, "Every schedule row needs a title") })),
  prizes: rows(z.object({ place: cell(80, "Every prize needs a place"), prize: cell(200, "Every prize needs a description") })),
  results: rows(z.object({ place: cell(80, "Every result needs a place"), team: cell(200, "Every result needs a team") })),
  gallery: rows(z.object({ url: urlCell, alt: cell(300, "Every photo needs a description") })),
  recap: optional(20_000), published: checked, sample: checked,
}).superRefine((v, ctx) => {
  if (v.endsAt && v.endsAt <= v.startsAt) ctx.addIssue({ code: "custom", path: ["endsAt"], message: "The event must end after it starts" });
  if (v.teamMax < v.teamMin) ctx.addIssue({ code: "custom", path: ["teamMax"], message: "This cannot be smaller than the minimum" });
  if (v.registrationClosesAt && v.registrationClosesAt > (v.endsAt ?? v.startsAt))
    ctx.addIssue({ code: "custom", path: ["registrationClosesAt"], message: "Registration must close before the event is over" });
});

export async function saveEvent(_: FormState, data: FormData): Promise<FormState> {
  await requireAction("admin");
  const p = parseForm(schema, data);
  if ("state" in p) return p.state;
  const { id: eventId, ...values } = p.data;
  const db = await getDb();
  if (eventId) {
    const saved = await db.update(event).set(values).where(eq(event.id, eventId)).returning({ id: event.id });
    if (!saved.length) return { ok: false, message: "This event was deleted by someone else." };
    refreshEvents();
    return { ok: true, message: values.published ? "Saved. The event is on the site." : "Saved. The event is hidden until you publish it." };
  }
  await db.insert(event).values({ ...values, slug: await uniqueSlug(event, values.title) });
  refreshEvents();
  redirect("/admin/events?done=added");
}

export async function deleteEvent(_: FormState, data: FormData): Promise<FormState> {
  await requireAction("admin");
  const p = parseForm(z.object({ id }), data);
  if ("state" in p) return p.state;
  await (await getDb()).delete(event).where(eq(event.id, p.data.id));
  refreshEvents();
  redirect("/admin/events?done=deleted");
}

export async function setRegistrationStatus(_: FormState, data: FormData): Promise<FormState> {
  await requireAction("admin");
  const p = parseForm(z.object({ id, status: z.enum(["received", "confirmed", "cancelled"], "Choose a status") }), data);
  if ("state" in p) return p.state;
  await (await getDb()).update(eventRegistration).set({ status: p.data.status }).where(eq(eventRegistration.id, p.data.id));
  refreshEvents();
  return { ok: true, message: "Saved." };
}

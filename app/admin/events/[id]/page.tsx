import { eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ConfirmForm, EditForm } from "@/components/admin/forms";
import { admin as c, PageHead } from "@/components/admin/ui";
import { event, eventRegistration, getDb } from "@/db";
import { deleteEvent, saveEvent } from "@/lib/admin/actions/events";
import { toDhakaInput } from "@/lib/admin/dhaka";
import { requirePage } from "@/lib/session";

export const metadata = { title: "Event" };
export default async function EditEvent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requirePage("admin", `/admin/events/${id}`);
  const db = await getDb();
  const [e] = id === "new" ? [] : await db.select().from(event).where(eq(event.id, id));
  if (!e && id !== "new") notFound();
  const count = e ? await db.$count(eventRegistration, eq(eventRegistration.eventId, e.id)) : 0;
  return (
    <>
      <PageHead title={e ? e.title : "Add an event"} back={{ href: "/admin/events", label: "events" }}>
        {e && <><Link className={c.small} href={`/admin/events/${e.id}/registrations`}>Registrations ({count})</Link>
          {e.published && <Link className={c.small} href={`/events/${e.slug}`}>View on site</Link>}</>}
      </PageHead>
      <EditForm key={id} action={saveEvent} id={e?.id} submit={e ? "Save changes" : "Add event"} groups={[
        { title: "Details", fields: [
          { name: "title", label: "Title", required: true, maxLength: 160, value: e?.title, hint: e ? "The page address stays the same if you rename it" : undefined },
          { name: "type", label: "Type", required: true, value: e?.type ?? "workshop", half: true, options: [
            { value: "competition", label: "Competition" }, { value: "workshop", label: "Workshop" }, { value: "talk", label: "Talk" }, { value: "social", label: "Social" }] },
          { name: "venue", label: "Venue", maxLength: 200, value: e?.venue ?? "", half: true },
          { name: "summary", label: "Summary", required: true, rows: 2, maxLength: 400, value: e?.summary, hint: "One or two sentences, shown in lists" },
          { name: "body", label: "Full description", rows: 8, maxLength: 20000, value: e?.body, hint: "Leave a blank line between paragraphs" },
          { name: "coverUrl", label: "Cover image address", type: "url", maxLength: 1000, value: e?.coverUrl ?? "", hint: "Starts with https://" },
        ] },
        { title: "Dates and capacity", text: "All times are Dhaka time.", fields: [
          { name: "startsAt", label: "Starts", type: "datetime-local", required: true, value: toDhakaInput(e?.startsAt), half: true },
          { name: "endsAt", label: "Ends", type: "datetime-local", value: toDhakaInput(e?.endsAt), half: true },
          { name: "registrationClosesAt", label: "Registration closes", type: "datetime-local", value: toDhakaInput(e?.registrationClosesAt), half: true, hint: "Leave empty for no registration on the site" },
          { name: "capacity", label: "Places (people)", type: "number", value: e?.capacity?.toString() ?? "", half: true, hint: "Leave empty for no limit" },
          { name: "teamMin", label: "Smallest team", type: "number", required: true, value: String(e?.teamMin ?? 1), half: true },
          { name: "teamMax", label: "Largest team", type: "number", required: true, value: String(e?.teamMax ?? 1), half: true, hint: "Use 1 for individual entry" },
        ] },
        { title: "Programme", fields: [
          { kind: "rows", name: "schedule", label: "Schedule", add: "Add time", value: e?.schedule ?? [], columns: [{ key: "time", label: "Time" }, { key: "title", label: "What happens" }] },
          { kind: "rows", name: "prizes", label: "Prizes", add: "Add prize", value: e?.prizes ?? [], columns: [{ key: "place", label: "Place" }, { key: "prize", label: "Prize" }] },
        ] },
        { title: "After the event", text: "Fill this in once the event is over.", fields: [
          { kind: "rows", name: "results", label: "Results", add: "Add result", value: e?.results ?? [], columns: [{ key: "place", label: "Place" }, { key: "team", label: "Team or person" }] },
          { name: "recap", label: "Recap", rows: 6, maxLength: 20000, value: e?.recap ?? "", hint: "Leave a blank line between paragraphs" },
          { kind: "rows", name: "gallery", label: "Photos", add: "Add photo", hint: "Describe each photo for people who cannot see it.", value: e?.gallery ?? [], columns: [{ key: "url", label: "Image address (https://)" }, { key: "alt", label: "Description" }] },
        ] },
        { title: "Visibility", fields: [
          { kind: "check", name: "published", label: "Published", value: e?.published ?? false, hint: "Hidden events are seen only in this admin area." },
          { kind: "check", name: "sample", label: "Sample content", value: e?.sample ?? false, hint: "Shows a Sample label. Untick once the details are real." },
        ] },
      ]} />
      {e && <div className={c.end}>
        <p className={c.quiet}>To take an event off the site and keep its registrations, untick Published.</p>
        <ConfirmForm action={deleteEvent} hidden={{ id: e.id }} trigger="Delete event" title="Delete this event?" confirm="Delete event"
          text={`"${e.title}"${count ? ` and its ${count} ${count === 1 ? "registration" : "registrations"}` : ""} will be removed for good. Export the registrations first if you need them.`} />
      </div>}
    </>
  );
}

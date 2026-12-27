import { asc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { ConfirmForm, EditForm } from "@/components/admin/forms";
import { admin as c, PageHead } from "@/components/admin/ui";
import { caseEntry, getDb, resource, user } from "@/db";
import { deleteResource, saveResource } from "@/lib/admin/actions/library";
import { toDhakaInput } from "@/lib/admin/dhaka";
import { requirePage } from "@/lib/session";

export const metadata = { title: "Resource" };
export default async function EditResource({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requirePage("admin", `/admin/casebank/resources/${id}`);
  const db = await getDb();
  const [row] = id === "new" ? [] : await db.select({ x: resource, by: user.name }).from(resource).leftJoin(user, eq(user.id, resource.submittedBy)).where(eq(resource.id, id));
  if (!row && id !== "new") notFound();
  const x = row?.x;
  const cases = await db.select({ value: caseEntry.id, label: caseEntry.title }).from(caseEntry).orderBy(asc(caseEntry.title));
  return (
    <>
      <PageHead title={x ? x.title : "Add a resource"} text={x?.status === "submitted" ? `Sent in${row.by ? ` by ${row.by}` : ""}. Check the source and permission, then set the status.` : undefined} back={{ href: "/admin/casebank?view=resources", label: "resources" }} />
      <EditForm key={id} action={saveResource} id={x?.id} submit={x ? "Save changes" : "Add resource"} groups={[
        { title: "Resource", fields: [
          { name: "title", label: "Title", required: true, maxLength: 200, value: x?.title },
          { name: "kind", label: "Type", required: true, value: x?.kind ?? "guide", half: true, options: [{ value: "guide", label: "Guide" }, { value: "template", label: "Template" }, { value: "deck", label: "Deck" }, { value: "session", label: "Session" }] },
          { name: "topic", label: "Topic", required: true, maxLength: 80, value: x?.topic, half: true },
          { name: "summary", label: "Summary", required: true, rows: 3, maxLength: 1000, value: x?.summary },
          { name: "caseId", label: "Related case", value: x?.caseId ?? "", options: [{ value: "", label: "None" }, ...cases] },
          { name: "body", label: "Notes or transcript", rows: 12, maxLength: 60000, value: x?.body, hint: "Leave a blank line between paragraphs. The AI tools search this text." },
          { name: "url", label: "Link to the file or recording", type: "url", maxLength: 1000, value: x?.url ?? "", hint: "Starts with https://" },
        ] },
        { title: "Session details", text: "Only for recorded sessions.", fields: [
          { name: "heldAt", label: "Held on", type: "datetime-local", value: toDhakaInput(x?.heldAt), half: true, hint: "Dhaka time" },
          { name: "speaker", label: "Speaker", maxLength: 160, value: x?.speaker ?? "", half: true },
        ] },
        { title: "Permission and status", text: "Without clear permission, people see only the summary.",
          note: { text: "This resource will be published as a summary only. Set permission to cleared once the owner agrees to share it.", when: { status: ["published"], permission: ["unclear", "denied"] } },
          fields: [
            { name: "level", label: "Who can open it", required: true, value: x?.level ?? "member", options: [{ value: "member", label: "Members and alumni" }, { value: "beginner", label: "Anyone signed in" }] },
            { name: "permission", label: "Permission to share", required: true, value: x?.permission ?? "unclear", half: true, options: [{ value: "cleared", label: "Cleared: the club may share it" }, { value: "unclear", label: "Unclear: not confirmed yet" }, { value: "denied", label: "Denied: the owner said no" }] },
            { name: "status", label: "Status", required: true, value: x?.status ?? "submitted", half: true, options: [{ value: "submitted", label: "Waiting for review" }, { value: "published", label: "Published" }, { value: "rejected", label: "Rejected" }] },
            { kind: "check", name: "sample", label: "Sample content", value: x?.sample ?? false, hint: "Shows a Sample label. Untick once the details are real." },
          ] },
      ]} />
      {x && <div className={c.end}>
        <p className={c.quiet}>To hide a resource and keep it here, set its status to rejected.</p>
        <ConfirmForm action={deleteResource} hidden={{ id: x.id }} trigger="Delete resource" title="Delete this resource?" text={`"${x.title}" is removed for everyone. This cannot be undone.`} confirm="Delete" />
      </div>}
    </>
  );
}

import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { ConfirmForm, EditForm } from "@/components/admin/forms";
import { admin as c, PageHead } from "@/components/admin/ui";
import { caseEntry, getDb, user } from "@/db";
import { deleteCase, saveCase } from "@/lib/admin/actions/library";
import { requirePage } from "@/lib/session";

export const metadata = { title: "Case" };
export default async function EditCase({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requirePage("admin", `/admin/casebank/cases/${id}`);
  const [row] = id === "new" ? [] : await (await getDb()).select({ x: caseEntry, by: user.name }).from(caseEntry).leftJoin(user, eq(user.id, caseEntry.submittedBy)).where(eq(caseEntry.id, id));
  if (!row && id !== "new") notFound();
  const x = row?.x;
  return (
    <>
      <PageHead title={x ? x.title : "Add a case"} text={x?.status === "submitted" ? `Sent in${row.by ? ` by ${row.by}` : ""}. Check the source and permission, then set the status.` : undefined} back={{ href: "/admin/casebank", label: "casebank" }} />
      <EditForm key={id} action={saveCase} id={x?.id} submit={x ? "Save changes" : "Add case"} groups={[
        { title: "Case", fields: [
          { name: "title", label: "Title", required: true, maxLength: 200, value: x?.title },
          { name: "summary", label: "Summary", required: true, rows: 3, maxLength: 1000, value: x?.summary, hint: "Every signed-in person can read this. Write it in your own words." },
          { name: "industry", label: "Industry", required: true, maxLength: 80, value: x?.industry, half: true },
          { name: "caseType", label: "Case type", required: true, maxLength: 80, value: x?.caseType, half: true },
          { name: "difficulty", label: "Level", required: true, value: x?.difficulty ?? "beginner", options: [{ value: "beginner", label: "Beginner" }, { value: "intermediate", label: "Intermediate" }, { value: "advanced", label: "Advanced" }] },
        ] },
        { title: "Source", text: "Record where the case first appeared, so its owner is credited.", fields: [
          { name: "competitionName", label: "Competition", maxLength: 160, value: x?.competitionName ?? "", half: true },
          { name: "organiser", label: "Organiser", maxLength: 160, value: x?.organiser ?? "", half: true },
          { name: "year", label: "Year", type: "number", value: x?.year?.toString() ?? "", half: true },
          { name: "sourceUrl", label: "Source page", type: "url", maxLength: 1000, value: x?.sourceUrl ?? "", half: true, hint: "Starts with https://" },
        ] },
        { title: "Permission and status", text: "You can publish a case without clear permission, but then people see only its summary and a link to the source. The full text and file stay hidden, even from members.",
          note: { text: "This case will be published as a summary only. Set permission to cleared once the owner agrees to share the full case.", when: { status: ["published"], permission: ["unclear", "denied"] } },
          fields: [
            { name: "permission", label: "Permission to share", required: true, value: x?.permission ?? "unclear", half: true, options: [{ value: "cleared", label: "Cleared: the club may share it" }, { value: "unclear", label: "Unclear: not confirmed yet" }, { value: "denied", label: "Denied: the owner said no" }] },
            { name: "status", label: "Status", required: true, value: x?.status ?? "submitted", half: true, options: [{ value: "submitted", label: "Waiting for review" }, { value: "published", label: "Published" }, { value: "rejected", label: "Rejected" }] },
          ] },
        { title: "Full case", text: "Members only, and only when permission is cleared.", fields: [
          { name: "body", label: "Text", rows: 14, maxLength: 60000, value: x?.body, hint: "Leave a blank line between paragraphs. The AI tools search this text." },
          { name: "fileUrl", label: "File address", type: "url", maxLength: 1000, value: x?.fileUrl ?? "", hint: "Starts with https://. Anyone who has this link can open it, so use a file with restricted sharing." },
          { kind: "check", name: "sample", label: "Sample content", value: x?.sample ?? false, hint: "Shows a Sample label. Untick once the case is real." },
        ] },
      ]} />
      {x && <div className={c.end}>
        <p className={c.quiet}>For a takedown request, set permission to denied to keep the summary, or delete the case.</p>
        <ConfirmForm action={deleteCase} hidden={{ id: x.id }} trigger="Delete case" title="Delete this case?" text={`"${x.title}" is removed for everyone. Practice answers written for it are kept without the case. This cannot be undone.`} confirm="Delete case" />
      </div>}
    </>
  );
}

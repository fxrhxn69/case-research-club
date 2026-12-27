import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { ConfirmForm, EditForm } from "@/components/admin/forms";
import { admin as c, PageHead } from "@/components/admin/ui";
import { committeeMember, getDb } from "@/db";
import { deleteCommittee, saveCommittee } from "@/lib/admin/actions/members";
import { requirePage } from "@/lib/session";

export const metadata = { title: "Committee member" };
export default async function EditCommittee({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requirePage("admin", `/admin/members/committee/${id}`);
  const [p] = id === "new" ? [] : await (await getDb()).select().from(committeeMember).where(eq(committeeMember.id, id));
  if (!p && id !== "new") notFound();
  return (
    <>
      <PageHead title={p ? p.name : "Add a committee member"} back={{ href: "/admin/members/committee", label: "committee" }} />
      <EditForm key={id} action={saveCommittee} id={p?.id} submit={p ? "Save changes" : "Add person"} groups={[
        { title: "Role", fields: [
          { name: "name", label: "Name", required: true, maxLength: 120, value: p?.name },
          { name: "position", label: "Position", required: true, maxLength: 120, value: p?.position, half: true },
          { name: "term", label: "Term", required: true, maxLength: 40, value: p?.term, half: true, hint: "Use the same text for everyone, such as 2026-27" },
          { name: "department", label: "Department", maxLength: 120, value: p?.department ?? "" },
          { name: "isCurrent", label: "On the current committee", kind: "check", value: p?.isCurrent ?? true },
        ] },
        { title: "Public profile", text: "Everything here is public. Ask before adding a photo or link.", fields: [
          { name: "bio", label: "Biography", rows: 5, maxLength: 2000, value: p?.bio ?? "" },
          { name: "photoUrl", label: "Photo address", type: "url", maxLength: 1000, value: p?.photoUrl ?? "", hint: "Starts with https://" },
          { name: "linkedin", label: "LinkedIn", type: "url", maxLength: 1000, value: p?.linkedin ?? "", hint: "Starts with https://" },
          { name: "sample", label: "Sample content", kind: "check", value: p?.sample ?? false, hint: "Shows a Sample label. Untick once the details are real." },
        ] },
      ]} />
      {p && <div className={c.end}>
        <p className={c.quiet}>To move someone to a past committee, untick &quot;On the current committee&quot;.</p>
        <ConfirmForm action={deleteCommittee} hidden={{ id: p.id }} trigger="Delete person" title={`Delete ${p.name}?`} text="Their committee profile is removed from the site. This cannot be undone." confirm="Delete" />
      </div>}
    </>
  );
}

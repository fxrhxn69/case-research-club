import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { ConfirmForm, EditForm } from "@/components/admin/forms";
import { admin as c, PageHead } from "@/components/admin/ui";
import { caseEntry, competition, getDb } from "@/db";
import { deleteCompetition, saveCompetition } from "@/lib/admin/actions/library";
import { toDhakaInput } from "@/lib/admin/dhaka";
import { requirePage } from "@/lib/session";

export const metadata = { title: "Competition" };
export default async function EditCompetition({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requirePage("admin", `/admin/competitions/${id}`);
  const db = await getDb();
  const [x] = id === "new" ? [] : await db.select().from(competition).where(eq(competition.id, id));
  if (!x && id !== "new") notFound();
  const used = await db.select({ industry: caseEntry.industry, caseType: caseEntry.caseType }).from(caseEntry);
  const tags = [...new Set(used.flatMap((u) => [u.industry, u.caseType]))].sort().slice(0, 30);
  return (
    <>
      <PageHead title={x ? x.name : "Add a competition"} back={{ href: "/admin/competitions", label: "competitions" }} />
      <EditForm key={id} action={saveCompetition} id={x?.id} submit={x ? "Save changes" : "Add competition"} groups={[
        { title: "Details", fields: [
          { name: "name", label: "Name", required: true, maxLength: 160, value: x?.name },
          { name: "organiser", label: "Organiser", required: true, maxLength: 160, value: x?.organiser, half: true },
          { name: "teamSize", label: "Team size", maxLength: 80, value: x?.teamSize ?? "", half: true },
          { name: "summary", label: "Summary", required: true, rows: 3, maxLength: 600, value: x?.summary },
          { name: "eligibility", label: "Who can enter", rows: 3, maxLength: 2000, value: x?.eligibility ?? "" },
          { name: "officialUrl", label: "Official page", type: "url", maxLength: 1000, value: x?.officialUrl ?? "", hint: "Starts with https://" },
        ] },
        { title: "Dates and rounds", text: "All times are Dhaka time.", fields: [
          { name: "deadline", label: "Registration deadline", type: "datetime-local", required: true, value: toDhakaInput(x?.deadline), half: true },
          { name: "startsAt", label: "Starts", type: "datetime-local", value: toDhakaInput(x?.startsAt), half: true },
          { kind: "rows", name: "rounds", label: "Rounds", add: "Add round", value: x?.rounds ?? [], columns: [{ key: "title", label: "Round" }, { key: "detail", label: "What it involves" }] },
        ] },
        { title: "Prep kit", text: "Members see cases that share a tag with this competition.", fields: [
          { name: "tags", label: "Tags", maxLength: 1000, value: x?.tags.join(", ") ?? "", hint: tags.length ? `Separate with commas. In the casebank now: ${tags.join(", ")}` : "Separate with commas. Use the industries and case types from the casebank" },
        ] },
        { title: "Visibility", fields: [
          { kind: "check", name: "published", label: "Published", value: x?.published ?? true },
          { kind: "check", name: "sample", label: "Sample content", value: x?.sample ?? false, hint: "Shows a Sample label. Untick once the details are real." },
        ] },
      ]} />
      {x && <div className={c.end}>
        <p className={c.quiet}>Past competitions move out of the calendar on their own.</p>
        <ConfirmForm action={deleteCompetition} hidden={{ id: x.id }} trigger="Delete competition" title="Delete this competition?" text={`"${x.name}" is removed from the calendar and from everyone's saved items. This cannot be undone.`} confirm="Delete" />
      </div>}
    </>
  );
}

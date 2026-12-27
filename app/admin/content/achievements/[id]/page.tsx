import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { ConfirmForm, EditForm } from "@/components/admin/forms";
import { admin as c, PageHead } from "@/components/admin/ui";
import { achievement, getDb } from "@/db";
import { deleteAchievement, saveAchievement } from "@/lib/admin/actions/publishing";
import { requirePage } from "@/lib/session";

export const metadata = { title: "Achievement" };
export default async function EditAchievement({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requirePage("admin", `/admin/content/achievements/${id}`);
  const [x] = id === "new" ? [] : await (await getDb()).select().from(achievement).where(eq(achievement.id, id));
  if (!x && id !== "new") notFound();
  return (
    <>
      <PageHead title={x ? x.competition : "Add an achievement"} back={{ href: "/admin/content", label: "site content" }} />
      <EditForm key={id} action={saveAchievement} id={x?.id} submit={x ? "Save changes" : "Add achievement"} groups={[{ title: "Result", fields: [
        { name: "competition", label: "Competition", required: true, maxLength: 200, value: x?.competition },
        { name: "placement", label: "Placement", required: true, maxLength: 120, value: x?.placement, half: true },
        { name: "year", label: "Year", type: "number", required: true, value: x ? String(x.year) : "", half: true },
        { name: "team", label: "Team members", maxLength: 1000, value: x?.team.join(", ") ?? "", hint: "Separate names with commas" },
        { name: "description", label: "Description", rows: 4, maxLength: 2000, value: x?.description ?? "" },
        { kind: "check", name: "sample", label: "Sample content", value: x?.sample ?? false, hint: "Shows a Sample label. Untick once the details are real." },
      ] }]} />
      {x && <div className={c.end}><span /><ConfirmForm action={deleteAchievement} hidden={{ id: x.id }} trigger="Delete achievement" title="Delete this achievement?" text={`${x.placement}, ${x.competition} ${x.year} is removed from the site. This cannot be undone.`} confirm="Delete" /></div>}
    </>
  );
}

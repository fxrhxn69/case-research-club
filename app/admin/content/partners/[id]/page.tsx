import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { ConfirmForm, EditForm } from "@/components/admin/forms";
import { admin as c, PageHead } from "@/components/admin/ui";
import { getDb, partner } from "@/db";
import { deletePartner, savePartner } from "@/lib/admin/actions/publishing";
import { requirePage } from "@/lib/session";

export const metadata = { title: "Partner" };
export default async function EditPartner({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requirePage("admin", `/admin/content/partners/${id}`);
  const [x] = id === "new" ? [] : await (await getDb()).select().from(partner).where(eq(partner.id, id));
  if (!x && id !== "new") notFound();
  return (
    <>
      <PageHead title={x ? x.name : "Add a partner"} back={{ href: "/admin/content", label: "site content" }} />
      <EditForm key={id} action={savePartner} id={x?.id} submit={x ? "Save changes" : "Add partner"} groups={[{ title: "Partner", text: "Add a partner only after they agree to be named.", fields: [
        { name: "name", label: "Name", required: true, maxLength: 160, value: x?.name },
        { name: "url", label: "Website", type: "url", maxLength: 1000, value: x?.url ?? "", hint: "Starts with https://" },
        { name: "logoUrl", label: "Logo address", type: "url", maxLength: 1000, value: x?.logoUrl ?? "", hint: "Starts with https://" },
        { name: "description", label: "Description", rows: 4, maxLength: 1000, value: x?.description ?? "" },
        { kind: "check", name: "sample", label: "Sample content", value: x?.sample ?? false, hint: "Shows a Sample label. Untick once the details are real." },
      ] }]} />
      {x && <div className={c.end}><span /><ConfirmForm action={deletePartner} hidden={{ id: x.id }} trigger="Delete partner" title="Delete this partner?" text={`${x.name} is removed from the site. This cannot be undone.`} confirm="Delete" /></div>}
    </>
  );
}

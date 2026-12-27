import type { Metadata } from "next";
import { AdminNav } from "@/components/admin/nav";
import { admin as c } from "@/components/admin/ui";
import { pendingCounts } from "@/lib/admin/queries";
import { requirePage } from "@/lib/session";

export const metadata: Metadata = { title: { default: "Admin", template: "%s | Admin | CRC" }, robots: { index: false, follow: false } };

// Layouts are not run again when moving between pages, so every admin page also calls requirePage itself.
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requirePage("admin", "/admin");
  const n = await pendingCounts();
  return (
    <div className={`wrap ${c.shell}`}>
      <AdminNav items={[
        { href: "/admin", label: "Overview" },
        { href: "/admin/members", label: "Members", count: n.applications },
        { href: "/admin/events", label: "Events" },
        { href: "/admin/competitions", label: "Competitions" },
        { href: "/admin/casebank", label: "Casebank", count: n.cases + n.resources },
        { href: "/admin/case-studies", label: "Case studies", count: n.studies },
        { href: "/admin/enquiries", label: "Enquiries", count: n.enquiries },
        { href: "/admin/content", label: "Site content" },
        { href: "/admin/ai", label: "AI usage", count: n.flagged },
      ]} />
      <div className={c.main}>{children}</div>
    </div>
  );
}

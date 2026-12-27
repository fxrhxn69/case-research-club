import { and, asc, eq, ilike, or } from "drizzle-orm";
import { InlineForm } from "@/components/admin/forms";
import { MemberTabs } from "@/components/admin/member-tabs";
import { admin as c, PageHead, Pager, Search, Table, Tabs } from "@/components/admin/ui";
import { getDb, user, type Role } from "@/db";
import { changeRole } from "@/lib/admin/actions/members";
import { contains, isEnvAdmin, one, type Search as Params } from "@/lib/admin/queries";
import { formatDate } from "@/lib/format";
import { requirePage } from "@/lib/session";

export const metadata = { title: "Accounts and roles" };
const roles: { value: Role; label: string }[] = [
  { value: "registered", label: "Registered" }, { value: "member", label: "Member" }, { value: "alumni", label: "Alumni" }, { value: "admin", label: "Admin" },
];
const size = 50;
export default async function People({ searchParams }: { searchParams: Params }) {
  const me = await requirePage("admin", "/admin/members/people");
  const params = await searchParams;
  const q = one(params.q).trim().slice(0, 100);
  const role = roles.find((r) => r.value === one(params.role))?.value;
  const page = Math.min(1e4, Math.max(1, Math.trunc(Number(one(params.page))) || 1));
  const where = and(role && eq(user.role, role), q ? or(ilike(user.name, contains(q)), ilike(user.email, contains(q)), ilike(user.department, contains(q))) : undefined);
  const db = await getDb();
  const [people, total] = await Promise.all([
    db.select({ id: user.id, name: user.name, email: user.email, verified: user.emailVerified, role: user.role, department: user.department, batch: user.batch, createdAt: user.createdAt })
      .from(user).where(where).orderBy(asc(user.name), asc(user.id)).limit(size).offset((page - 1) * size),
    db.$count(user, where),
  ]);
  const href = (next: { role?: string; page?: number }) => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (next.role) p.set("role", next.role);
    if (next.page && next.page > 1) p.set("page", String(next.page));
    return `/admin/members/people${p.size ? `?${p}` : ""}`;
  };
  return (
    <>
      <PageHead title="Members" text="Roles decide what each person can open. Admins can see and change everything in this area." />
      <MemberTabs current="people" />
      <Tabs label="Filter by role" items={[{ href: href({}), label: "All", current: !role }, ...roles.map((r) => ({ href: href({ role: r.value }), label: r.label, current: role === r.value }))]}>
        <Search action="/admin/members/people" label="Name, email or department" value={q} keep={{ role: role ?? "" }} />
      </Tabs>
      <p className={c.quiet}>{total} {total === 1 ? "account" : "accounts"}. The Admin filter uses saved roles, so admins set in ADMIN_EMAILS may be listed under another role.</p>
      <Table caption="Accounts" head={["Person", "Department", "Joined", "Role"]} empty="No accounts match. Try a shorter search or another role."
        rows={people.map((u) => ({ key: u.id, cells: [
          <><strong>{u.name}</strong><span className={c.sub}>{u.email}{!u.verified && " (not confirmed)"}</span></>,
          [u.department, u.batch].filter(Boolean).join(", ") || "Not given", formatDate(u.createdAt),
          isEnvAdmin(u.email) ? <><strong>Admin</strong><span className={c.sub}>Set in the site&apos;s ADMIN_EMAILS setting. To change it, remove the address there{u.verified ? "" : ". On the live site it applies once the email is confirmed"}.</span></>
            : u.id === me.id ? <><strong>Admin</strong><span className={c.sub}>This is you. Another admin must change your role.</span></>
              : <InlineForm key="f" action={changeRole} hidden={{ id: u.id }} select={{ name: "role", label: `Role for ${u.name}`, value: u.role, options: roles }} />,
        ] }))} />
      <Pager page={page} total={total} size={size} href={(n) => href({ role, page: n })} />
    </>
  );
}

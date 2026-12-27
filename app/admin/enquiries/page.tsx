import { desc, eq } from "drizzle-orm";
import { InlineForm } from "@/components/admin/forms";
import { admin as c, PageHead, Tabs } from "@/components/admin/ui";
import { enquiry, getDb } from "@/db";
import { saveEnquiry } from "@/lib/admin/actions/publishing";
import { one, type Search } from "@/lib/admin/queries";
import { formatDateTime } from "@/lib/format";
import { requirePage } from "@/lib/session";

export const metadata = { title: "Enquiries" };
const statuses = [["new", "New"], ["in progress", "In progress"], ["closed", "Closed"]] as const;
const topics = { sponsorship: "Sponsorship", clubs: "Other clubs", media: "Media", membership: "Membership", takedown: "Takedown request", general: "General" };
export default async function Enquiries({ searchParams }: { searchParams: Search }) {
  await requirePage("admin", "/admin/enquiries");
  const params = await searchParams;
  const status = statuses.find(([v]) => v === one(params.status))?.[0] ?? "new";
  const db = await getDb();
  const [list, ...counts] = await Promise.all([
    db.select().from(enquiry).where(eq(enquiry.status, status)).orderBy(desc(enquiry.createdAt)).limit(200), ...statuses.map(([v]) => db.$count(enquiry, eq(enquiry.status, v))),
  ]);
  return (
    <>
      <PageHead title="Enquiries" text="Messages from the contact and partner pages. Assign each one so it gets a single reply." />
      <Tabs label="Filter by status" items={statuses.map(([v, label], i) => ({ href: `/admin/enquiries?status=${encodeURIComponent(v)}`, label, count: counts[i], current: v === status }))} />
      {list.length ? (
        <ul className={c.queue}>
          {list.map((x) => (
            <li key={x.id}>
              <div>
                <h2>{x.name}{x.organisation && `, ${x.organisation}`}</h2>
                <dl className={c.facts}>
                  <div><dt>Topic</dt><dd>{topics[x.topic] ?? x.topic}</dd></div><div><dt>Received</dt><dd>{formatDateTime(x.createdAt)}</dd></div><div><dt>Email</dt><dd>{x.email}</dd></div>
                </dl>
                <p className={c.prose}>{x.message}</p>
              </div>
              <div>
                <InlineForm action={saveEnquiry} hidden={{ id: x.id }} select={{ name: "status", label: `Status of the enquiry from ${x.name}`, value: x.status, options: statuses.map(([value, label]) => ({ value, label })) }}
                  input={{ name: "assignee", label: "Assigned to", value: x.assignee ?? "" }} />
                <div><a className={c.small} href={`mailto:${encodeURIComponent(x.email)}?subject=${encodeURIComponent("Your message to Case Research Club")}`}>Reply by email</a></div>
              </div>
            </li>
          ))}
        </ul>
      ) : <p className={c.empty}>{status === "new" ? "No new enquiries. Messages sent through the site appear here." : "Nothing here."}</p>}
    </>
  );
}

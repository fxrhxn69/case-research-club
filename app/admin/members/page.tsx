import { asc, desc, eq, ne } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { ReviewForm } from "@/components/admin/forms";
import { MemberTabs } from "@/components/admin/member-tabs";
import { admin as c, PageHead, Status, Table } from "@/components/admin/ui";
import { getDb, membershipApplication as app, user } from "@/db";
import { reviewApplication } from "@/lib/admin/actions/members";
import { formatDate, formatShortDate } from "@/lib/format";
import { requirePage } from "@/lib/session";

export const metadata = { title: "Applications" };
export default async function Applications() {
  await requirePage("admin", "/admin/members");
  const db = await getDb();
  const reviewer = alias(user, "reviewer");
  const [pending, recent] = await Promise.all([
    db.select({ a: app, name: user.name, email: user.email, verified: user.emailVerified }).from(app).innerJoin(user, eq(user.id, app.userId))
      .where(eq(app.status, "pending")).orderBy(asc(app.createdAt)),
    db.select({ id: app.id, name: user.name, kind: app.kind, status: app.status, note: app.reviewNote, at: app.reviewedAt, by: reviewer.name }).from(app)
      .innerJoin(user, eq(user.id, app.userId)).leftJoin(reviewer, eq(reviewer.id, app.reviewedBy)).where(ne(app.status, "pending")).orderBy(desc(app.reviewedAt)).limit(20),
  ]);
  return (
    <>
      <PageHead title="Members" text="Check the student ID, department and batch before approving. An email address does not prove that someone studies at BUP." />
      <MemberTabs current="applications" />
      {pending.length ? (
        <ul className={c.queue}>
          {pending.map(({ a, name, email, verified }) => (
            <li key={a.id}>
              <div>
                <h2>{name}</h2>
                <dl className={c.facts}>
                  <div><dt>Applying as</dt><dd>{a.kind === "alumni" ? "Alumni" : "Member"}</dd></div>
                  <div><dt>Student ID</dt><dd>{a.studentId}</dd></div>
                  <div><dt>Department</dt><dd>{a.department}</dd></div>
                  <div><dt>Batch</dt><dd>{a.batch}</dd></div>
                  <div><dt>Email</dt><dd>{email}{!verified && " (not confirmed)"}</dd></div>
                  <div><dt>Applied</dt><dd>{formatDate(a.createdAt)}</dd></div>
                </dl>
                <p className={c.prose}>{a.reason}</p>
              </div>
              <ReviewForm action={reviewApplication} hidden={{ id: a.id }} noteLabel="Note to the applicant" hint="Optional. It is included in their email and shown on their dashboard."
                choices={[{ value: "approved", label: "Approve", solid: true }, { value: "rejected", label: "Reject" }]} />
            </li>
          ))}
        </ul>
      ) : <p className={c.empty}>No applications are waiting. New ones appear here when someone applies on the Join page.</p>}
      <section className={c.block}>
        <h2>Recent decisions</h2>
        <Table caption="Recent decisions" head={["Applicant", "Decision", "Reviewed", "Note"]} empty="Decisions will be listed here."
          rows={recent.map((r) => ({ key: r.id, cells: [
            <><strong>{r.name}</strong><span className={c.sub}>{r.kind === "alumni" ? "Alumni" : "Member"}</span></>,
            <Status key="s" value={r.status} />, <>{r.at && formatShortDate(r.at)}{r.by && <span className={c.sub}>{r.by}</span>}</>, r.note ?? "None",
          ] }))} />
      </section>
    </>
  );
}

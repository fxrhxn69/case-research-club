import type { Metadata } from "next";
import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { getDb, membershipApplication } from "@/db";
import { formatDate } from "@/lib/format";
import { getUser, type CurrentUser } from "@/lib/session";
import { JoinForm, PendingHeading } from "@/components/public/join-form";
import shared from "@/components/public/public.module.css";
import css from "@/components/public/join.module.css";

export const metadata: Metadata = { title: "Join the club", description: "What members get, how approval works and how to apply to Case Research Club." };

const access = [
  ["Case studies by members", "Read", "Read and write"],
  ["Competition calendar", "Full calendar", "Full calendar and prep kits"],
  ["Casebank", "Titles and summaries", "Full cases we have permission to share"],
  ["Resources and sessions", "Beginner items", "All items and recordings"],
  ["AI tools", "No", "Ask the casebank and practice feedback"],
];
const faq = [
  ["Do I need a BUP email address?", "No. You can sign up with any email address. We ask for your student ID, department and batch so an executive can check your application."],
  ["Do I need competition experience?", "No. Say what you want to learn when you apply."],
  ["How long does approval take?", "An executive reads each application by hand, so we cannot promise a time. This page shows the current status whenever you log in."],
  ["What if my application is not approved?", "This page shows the result and any note the executive left. You can then apply again."],
  ["I have graduated. Can I join?", "Former members can apply as alumni. Alumni can read and write the same things as members, with a smaller monthly allowance for the AI tools."],
  ["Will my name appear on the website?", "Only if you turn on your directory listing in your profile. It is off to begin with. If you publish a case study, your name appears on it."],
];

export default async function Join() {
  const user = await getUser();
  const [application] = user ? await (await getDb()).select({
    status: membershipApplication.status, note: membershipApplication.reviewNote, createdAt: membershipApplication.createdAt, kind: membershipApplication.kind,
  }).from(membershipApplication).where(eq(membershipApplication.userId, user.id)).orderBy(desc(membershipApplication.createdAt)).limit(1) : [];
  const now = !user ? 0 : user.role !== "registered" ? 3 : application?.status === "pending" ? 2 : 1;
  const steps = [
    ["Sign up", "Create an account with any email address. This alone opens the calendar and beginner resources."],
    ["Apply", "Send your student ID, department, batch and a short reason."],
    ["Review", "An executive checks the application and approves or rejects it. They can leave you a note."],
    ["Start", "Once approved, full cases, recordings and the AI tools open on your account."],
  ];
  return (
    <>
      <div className="wrap page" style={{ minHeight: 0 }}>
        <div className="page-head" style={{ marginBottom: 0 }}>
          <h1>Join the club</h1>
          <div>
            <p className="lead">Practise on real cases, compete with a team and publish what you find.</p>
            {!user && <Link href="/login?mode=signup&next=/join" className="button">Create an account</Link>}
          </div>
        </div>
      </div>
      {user && (
        <section className={css.apply} id="apply">
          <div className="wrap section split"><Status user={user} application={application} /></div>
        </section>
      )}
      <section className="wrap section">
        <h2>How approval works</h2>
        <ol className={css.steps}>{steps.map(([title, text], i) => <li key={title} data-now={i === now} aria-current={user && i === now ? "step" : undefined}><strong>{title}</strong><span>{text}</span></li>)}</ol>
        {!user && <p style={{ marginTop: "1.5rem" }}>Already signed up? <Link href="/login?next=/join">Log in to apply</Link>.</p>}
      </section>
      <section className="wrap section" style={{ paddingTop: 0 }}>
        <h2>What you get</h2>
        <table className={css.table}>
          <thead><tr><th scope="col">Access</th><th scope="col">Free account</th><th scope="col">Member</th></tr></thead>
          <tbody>{access.map(([what, free, member]) => <tr key={what}><th scope="row">{what}</th><td>{free}</td><td className={css.full}>{member}</td></tr>)}</tbody>
        </table>
      </section>
        <section className="wrap section split" style={{ paddingTop: 0 }}>
          <div><h2>Questions</h2><Link href="/contact?topic=membership" className="text-link">Ask something else</Link></div>
          <div className={shared.faq}>{faq.map(([q, a]) => <details key={q} name="faq"><summary>{q}</summary><p>{a}</p></details>)}</div>
        </section>
    </>
  );
}

type Application = { status: "pending" | "approved" | "rejected"; note: string | null; createdAt: Date; kind: "member" | "alumni" };
function Status({ user, application: a }: { user: CurrentUser; application?: Application }) {
  if (user.role !== "registered") return (
    <>
      <h2>You already have access</h2>
      <div className={css.status}>
        <p>{user.role === "admin" ? "Your account has executive access, so you do not need to apply." : `Your account has ${user.role === "alumni" ? "alumni" : "member"} access.`}</p>
        <Link href="/casebank" className="button">Open the casebank</Link>
        <Link href="/dashboard/profile" className="text-link">Choose whether to appear in the directory</Link>
      </div>
    </>
  );
  if (a?.status === "pending") return (
    <>
      <PendingHeading>Your application is waiting</PendingHeading>
      <div className={css.status}>
        <p>You applied for {a.kind === "alumni" ? "alumni" : "member"} access on {formatDate(a.createdAt)}. An executive has not reviewed it yet. You do not need to do anything.</p>
        <p>Until then you can use the <Link href="/competitions">competition calendar</Link> and the <Link href="/casebank/resources">beginner resources</Link>.</p>
        <p>Made a mistake? <Link href="/contact?topic=membership">Tell us</Link>, and we will look at it before we decide.</p>
      </div>
    </>
  );
  return (
    <>
      <div>
        <h2>{a?.status === "rejected" ? "Apply again" : "Apply for membership"}</h2>
        {a?.status === "rejected" ? (
          <div className={css.status} style={{ marginTop: "1.25rem" }}>
            <p style={{ margin: 0 }}>Your application from {formatDate(a.createdAt)} was not approved.</p>
            {a.note ? <><p style={{ margin: 0 }}>The executive&rsquo;s note:</p><blockquote>{a.note}</blockquote></> : <p style={{ margin: 0 }}>The executive did not leave a note. <Link href="/contact?topic=membership">Ask us why</Link>.</p>}
          </div>
        ) : <p>Signed in as {user.name}. An executive will check these details.</p>}
      </div>
      <JoinForm department={user.department} batch={user.batch} />
    </>
  );
}

import Link from "next/link";
import c from "@/components/account/account.module.css";
import { applications, attempts, openCompetitions, registrations, registrationState, savedItems, studies, studyState } from "@/components/account/queries";
import { RemoveSaved } from "@/components/account/remove-saved";
import { Block } from "@/components/account/ui";
import { getAllowance } from "@/lib/ai/usage";
import { formatDate, formatShortDate } from "@/lib/format";
import { hasAccess, requirePage, type CurrentUser } from "@/lib/session";

type Step = { title: string; text: string; href: string; label: string; more?: { href: string; label: string }[] };
/** The most useful thing to do now, by role and situation. */
function nextStep(user: CurrentUser, application: { status: string } | undefined, changes: boolean): Step {
  if (user.role === "admin") return { title: "See what is waiting", text: "Applications, case studies and enquiries need an executive.", href: "/admin", label: "Open admin", more: [{ href: "/casebank", label: "Browse the casebank" }] };
  if (changes) return { title: "An executive has asked for changes", text: "Read the note on your case study below, make the changes, then send it in again.", href: "/dashboard/activity", label: "Read the note" };
  if (user.role === "registered") {
    const explore = [{ href: "/competitions", label: "See the full calendar" }, { href: "/casebank/resources", label: "Start with beginner guides" }];
    if (application?.status === "pending") return { title: "Your application is being reviewed", text: "An executive will check your details and email you. Until then, everything open to registered accounts is yours to use.", href: "/competitions", label: "Find a competition", more: explore.slice(1) };
    return { title: "Apply for membership", text: "Members read full cases, use the AI tools and publish case studies. You need your student ID, department and batch.", href: "/join", label: "Apply now", more: explore };
  }
  if (!user.bio) return { title: "Finish your profile", text: "Add your interests and skills so other members can find a teammate. You choose whether it is public.", href: "/dashboard/profile", label: "Edit profile", more: [{ href: "/casebank/practice", label: "Practise a case" }] };
  return { title: "Practise a case", text: "Write an answer, then get feedback on structure, analysis, feasibility and presentation.", href: "/casebank/practice", label: "Start practising", more: [{ href: "/casebank/ask", label: "Ask the casebank" }, { href: "/case-studies/write", label: "Write a case study" }, { href: "/casebank/contribute", label: "Contribute a case" }] };
}
const applicationState = { pending: "Waiting for review", approved: "Approved", rejected: "Not approved" };

export default async function Dashboard() {
  const user = await requirePage("registered", "/dashboard");
  const member = hasAccess(user, "member");
  const [deadlines, saved, events, applied, drafts, practice, allowance] = await Promise.all([
    openCompetitions(4), savedItems(user.id), registrations(user.id), applications(user.id), studies(user.id, true),
    member ? attempts(user.id, 4) : [], member ? getAllowance(user.id, user.role) : null,
  ]);
  const step = nextStep(user, applied[0], drafts.some((d) => d.status === "changes"));
  const now = new Date();
  const upcoming = events.filter((e) => e.startsAt >= now && e.status !== "cancelled");
  const a = applied[0];
  return (
    <>
      <div className={c.topRow}><div><h1>Your dashboard</h1></div></div>
      <section className={c.next} aria-labelledby="next-step">
        <div>
          <h2 id="next-step">{step.title}</h2>
          <p>{step.text}</p>
          {step.more && <ul>{step.more.map((m) => <li key={m.href}><Link href={m.href}>{m.label}</Link></li>)}</ul>}
        </div>
        <Link className="button" href={step.href}>{step.label}</Link>
      </section>
      <div className={c.columns}>
        <div>
          <Block title="Next deadlines" more={{ href: "/competitions", label: "Full calendar" }} empty="No competitions are open right now. New ones appear here with their deadlines."
            items={deadlines.map((d) => ({ key: d.id, date: formatShortDate(d.deadline), title: d.name, href: `/competitions/${d.slug}`, sub: d.organiser, sample: d.sample }))} />
          <Block title="Your events" empty={<>You have not registered for anything coming up. <Link href="/events">See events</Link></>}
            items={upcoming.map((e) => ({ key: e.id, date: formatShortDate(e.startsAt), title: e.title, href: e.published ? `/events/${e.slug}` : undefined, sub: [e.venue, e.team && `Team ${e.team}`].filter(Boolean).join(", "), state: registrationState[e.status], sample: e.sample }))} />
          <Block title="Saved" empty="Save a competition, case or resource and it will be kept here."
            items={saved.map((s) => ({ key: s.savedId, title: s.title, href: s.href, sub: s.label, sample: s.sample, action: <RemoveSaved id={s.savedId} title={s.title} /> }))} />
        </div>
        <div>
          {(a || !member) && <Block title="Membership" empty={<>You have not applied yet. <Link href="/join">Apply for membership</Link></>}
            items={a ? [{ key: a.id, title: a.kind === "alumni" ? "Alumni application" : "Member application", sub: <>Sent {formatDate(a.at)}{a.note && <><br />Note: {a.note}</>}</>, state: applicationState[a.status], act: a.status === "pending" }] : []} />}
          {member && <Block title="Case study drafts" empty={<>Nothing in progress. <Link href="/case-studies/write">Write a case study</Link></>}
            items={drafts.map((d) => ({ key: d.id, title: d.title || "Untitled draft", href: `/case-studies/write/${d.id}`, sub: d.status === "changes" && d.note ? `Note: ${d.note}` : `Edited ${formatShortDate(d.updatedAt)}`, state: studyState[d.status], act: d.status === "changes" }))} />}
          {member && <Block title="Practice" more={{ href: "/casebank/practice", label: "Practise again" }} empty={<>Your answers and feedback are kept here, seen only by you. <Link href="/casebank/practice">Try a case</Link></>}
            items={practice.map((p) => ({ key: p.id, title: p.title ?? "Case no longer available", href: `/casebank/practice/${p.id}`, sub: formatDate(p.at), state: p.feedback ? "Feedback ready" : "No feedback" }))} />}
          {allowance && (
            <section className={c.block}>
              <h2>AI allowance</h2>
              {([["Questions", allowance.ask], ["Practice feedback", allowance.practice]] as const).map(([label, x]) => (
                <div key={label} className={c.meter}>
                  <div><strong>{label}</strong><span>{Math.max(0, x.limit - x.used)} of {x.limit} left</span></div>
                  <meter min={0} max={x.limit || 1} value={Math.min(x.used, x.limit)} aria-label={`${label} used this month`}>{x.used} of {x.limit} used</meter>
                </div>
              ))}
              <p>Starts again on the first of each month.</p>
            </section>
          )}
        </div>
      </div>
    </>
  );
}

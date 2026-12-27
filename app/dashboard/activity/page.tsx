import Link from "next/link";
import c from "@/components/account/account.module.css";
import { applications, attempts, contributions, registrations, registrationState, reviewState, studies, studyState } from "@/components/account/queries";
import { Block } from "@/components/account/ui";
import { formatDate, formatShortDate } from "@/lib/format";
import { hasAccess, requirePage } from "@/lib/session";

export const metadata = { title: "Activity" };
const applicationState = { pending: "Waiting for review", approved: "Approved", rejected: "Not approved" };
export default async function Activity() {
  const user = await requirePage("registered", "/dashboard/activity");
  const member = hasAccess(user, "member");
  // Former members keep sight of what they sent in, so these load for everyone.
  const [written, sent, practice, events, applied] = await Promise.all([studies(user.id), contributions(user.id), attempts(user.id, 100), registrations(user.id), applications(user.id)]);
  return (
    <>
      <div className={c.topRow}><div><h1>Activity</h1><p>Everything you have sent in, and where it stands.</p></div></div>
      <div className={c.columns}>
        <div>
          {(member || written.length > 0) && <Block title="Case studies" empty={<>You have not written one yet. <Link href="/case-studies/write">Write a case study</Link></>}
            items={written.map((s) => ({ key: s.id, title: s.title || "Untitled draft", state: studyState[s.status], act: s.status === "changes",
              href: s.status === "published" ? `/case-studies/${s.slug}` : !member ? undefined : `/case-studies/write/${s.id}`,
              sub: <>{s.topic && `${s.topic}, `}edited {formatDate(s.updatedAt)}{s.status === "changes" && s.note && <><br />Note from the committee: {s.note}</>}</> }))} />}
          {(member || practice.length > 0) && <Block title="Practice answers" empty={<>Your practice answers are listed here, seen only by you. <Link href="/casebank/practice">Try a case</Link></>}
            items={practice.map((p) => ({ key: p.id, date: formatShortDate(p.at), title: p.title ?? "Case no longer available", href: member ? `/casebank/practice/${p.id}` : undefined, state: p.feedback ? "Feedback ready" : "No feedback" }))} />}
          {(member || sent.length > 0) && <Block title="Casebank contributions" empty={<>Cases, decks and notes you share are listed here. <Link href="/casebank/contribute">Contribute</Link></>}
            items={sent.map((s) => ({ key: s.id, title: s.title, href: s.status === "published" ? s.href : undefined, sub: `${s.label}, sent ${formatDate(s.at)}`, state: reviewState[s.status] }))} />}
        </div>
        <div>
          <Block title="Event registrations" empty={<>Your event registrations are listed here. <Link href="/events">See events</Link></>}
            items={[...events].reverse().map((e) => ({ key: e.id, date: formatShortDate(e.startsAt), title: e.title, href: e.published ? `/events/${e.slug}` : undefined, sub: e.team ? `Team ${e.team}` : undefined, state: registrationState[e.status], sample: e.sample }))} />
          {(!member || applied.length > 0) && <Block title="Membership applications" empty={<>You have not applied yet. <Link href="/join">Apply for membership</Link></>}
            items={applied.map((a) => ({ key: a.id, title: a.kind === "alumni" ? "Alumni" : "Member", sub: <>Sent {formatDate(a.at)}{a.note && <><br />Note: {a.note}</>}</>, state: applicationState[a.status], act: a.status === "pending" }))} />}
        </div>
      </div>
    </>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatDateTime } from "@/lib/format";
import { getUser } from "@/lib/session";
import { getEvent, placesTaken } from "@/components/public/data";
import { isPast, registrationState, teamRule } from "@/components/public/event-rules";
import { RegisterForm } from "@/components/public/register-form";
import shared from "@/components/public/public.module.css";

type Props = { params: Promise<{ event: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const e = await getEvent((await params).event);
  return { title: e ? `Register for ${e.title}` : "Event not found" };
}

export default async function Register({ params }: Props) {
  const e = await getEvent((await params).event);
  if (!e) notFound();
  const [taken, user] = await Promise.all([placesTaken(e.id), getUser()]);
  const reg = registrationState(e, taken);
  const closed = isPast(e) ? "This event has finished." : {
    none: "The club is not taking registrations for this event on the website.",
    closed: "Registration for this event has closed.", full: "Every place at this event has been taken.", open: "",
  }[reg.state];
  return (
    <div className="wrap page">
      <div className="page-head">
        <div>
          <Link href={`/events/${e.slug}`} className="text-link">Back to event details</Link>
          <h1>Register</h1>
        </div>
        <div>
          <p className="lead"><strong>{e.title}</strong><br />{formatDateTime(e.startsAt)}{e.venue && <><br />{e.venue}</>}<br />{teamRule(e.teamMin, e.teamMax)}</p>
          {e.sample && <p><span className={shared.tag}>Sample</span> This is not a real event.</p>}
        </div>
      </div>
      <RegisterForm slug={e.slug} teamMin={e.teamMin} teamMax={e.teamMax} left={reg.left} closed={closed}
        name={user?.name} email={user?.email} />
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatDateTime, paragraphs, safeUrl } from "@/lib/format";
import { getEvent, placesTaken } from "@/components/public/data";
import { eventTypes, isPast, registrationState, teamRule } from "@/components/public/event-rules";
import { Gallery } from "@/components/public/gallery";
import shared from "@/components/public/public.module.css";
import css from "@/components/public/events.module.css";

type Props = { params: Promise<{ event: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const e = await getEvent((await params).event);
  return e ? { title: e.title, description: e.summary } : { title: "Event not found" };
}

export default async function EventPage({ params }: Props) {
  const e = await getEvent((await params).event);
  if (!e) notFound();
  const past = isPast(e);
  const taken = past ? 0 : await placesTaken(e.id);
  const reg = registrationState(e, taken);
  const cover = safeUrl(e.coverUrl);
  const photos = e.gallery.flatMap((g) => (safeUrl(g.url) ? [{ url: g.url, alt: g.alt }] : []));
  return (
    <article className="wrap page">
      <header className={css.head}>
        <div><Link href="/events" className="text-link">All events</Link></div>
        <h1>{e.title}</h1>
        <p className="lead">{e.summary}</p>
        {e.sample && <p><span className={shared.tag}>Sample</span> This is placeholder content, not a real event.</p>}
      </header>
      {cover && <img src={cover} alt="" className={css.cover} />}
      <div className={css.detail}>
        <div className={css.sections}>
          {past && (
            <section>
              <h2>Recap</h2>
              {e.recap ? <div className={shared.prose}>{paragraphs(e.recap).map((p, i) => <p key={i}>{p}</p>)}</div>
                : <p>This event has finished. The club has not published a recap yet.</p>}
            </section>
          )}
          {past && e.results.length > 0 && (
            <section>
              <h2>Results</h2>
              <ol className={`${shared.rows} ${css.winners}`}>{e.results.map((r, i) => <li key={i} className={shared.pair}><span>{r.place}</span><span>{r.team}</span></li>)}</ol>
            </section>
          )}
          {photos.length > 0 && <section><h2>Photos</h2><Gallery photos={photos} /></section>}
          {e.body && (
            <section>
              <h2>About this event</h2>
              <div className={shared.prose}>{paragraphs(e.body).map((p, i) => <p key={i}>{p}</p>)}</div>
            </section>
          )}
          {!past && e.schedule.length > 0 && (
            <section>
              <h2>Schedule</h2>
              <ol className={shared.rows}>{e.schedule.map((s, i) => <li key={i} className={shared.pair}><span>{s.time}</span><span>{s.title}</span></li>)}</ol>
            </section>
          )}
          {!past && e.teamMax > 1 && (
            <section>
              <h2>Team rules</h2>
              <p>{teamRule(e.teamMin, e.teamMax)}. One person registers for the whole team, and nobody can be in two teams.</p>
            </section>
          )}
          {!past && e.prizes.length > 0 && (
            <section>
                <h2>Prizes</h2>
                <ul className={shared.rows}>{e.prizes.map((p, i) => <li key={i} className={shared.pair}><span>{p.place}</span><span>{p.prize}</span></li>)}</ul>
            </section>
          )}
        </div>
        <aside className={css.aside} aria-label="Event details">
          <h2>{past ? "Details" : { none: "Details", open: "Registration is open", closed: "Registration has closed", full: "This event is full" }[reg.state]}</h2>
          <dl>
            <div><dt>Type</dt><dd>{eventTypes[e.type]}</dd></div>
            <div><dt>{past ? "Held" : "Starts"}</dt><dd><time dateTime={e.startsAt.toISOString()}>{formatDateTime(e.startsAt)}</time></dd></div>
            {!past && e.endsAt && <div><dt>Ends</dt><dd>{formatDateTime(e.endsAt)}</dd></div>}
            {e.venue && <div><dt>Venue</dt><dd>{e.venue}</dd></div>}
            {!past && reg.state !== "none" && <div><dt>Entry</dt><dd>{teamRule(e.teamMin, e.teamMax)}</dd></div>}
            {!past && reg.state === "open" && <div><dt>Register by</dt><dd>{formatDateTime(e.registrationClosesAt!)}</dd></div>}
            {!past && reg.state === "open" && reg.left !== null && <div><dt>Places</dt><dd>{reg.left} of {e.capacity} left</dd></div>}
          </dl>
          {!past && reg.state === "open" && e.capacity !== null && (
            <div className={css.meter} aria-hidden="true"><span style={{ width: `${Math.min(100, (taken / e.capacity) * 100)}%` }} /></div>
          )}
          {!past && reg.state === "open" && <Link href={`/events/${e.slug}/register`} className="button">Register</Link>}
          {!past && reg.state === "none" && <p>The club is not taking registrations for this event on the website.</p>}
          {!past && (reg.state === "closed" || reg.state === "full") && <p>Questions about a place? <Link href="/contact">Contact the club</Link>.</p>}
          {past && <p>See <Link href="/events">what is coming up next</Link>.</p>}
        </aside>
      </div>
    </article>
  );
}

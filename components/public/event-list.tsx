"use client";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import Link from "next/link";
import { Choices, useQuery } from "./choices";
import { eventTypes } from "./event-rules";
import shared from "./public.module.css";
import css from "./events.module.css";

export type EventRow = {
  slug: string; title: string; type: keyof typeof eventTypes; summary: string; venue: string | null; sample: boolean;
  past: boolean; iso: string; day: string; month: string; year: string; time: string; closes: string | null;
};

export function EventList({ events }: { events: EventRow[] }) {
  const [params, setQuery] = useQuery();
  const types = Object.keys(eventTypes).filter((t) => events.some((e) => e.type === t)) as EventRow["type"][];
  const years = [...new Set(events.map((e) => e.year))].sort().reverse();
  const type = types.find((t) => t === params.get("type")) ?? "";
  const year = years.find((y) => y === params.get("year")) ?? "";
  const shown = events.filter((e) => (!type || e.type === type) && (!year || e.year === year));
  const upcoming = shown.filter((e) => !e.past);
  const past = shown.filter((e) => e.past).reverse();
  const filtered = !!(type || year);

  if (!events.length) return (
    <div className={`${shared.empty} notice`}><strong>No events yet</strong>Events appear here with their date, venue and registration as soon as the club publishes them.</div>
  );
  return (
    <MotionConfig reducedMotion="user">
      <div className={shared.filters}>
        <Choices label="Type" value={type} onChange={(v) => setQuery({ type: v })}
          options={[{ value: "", label: "All" }, ...types.map((t) => ({ value: t, label: eventTypes[t] }))]} />
        <Choices label="Year" value={year} onChange={(v) => setQuery({ year: v })}
          options={[{ value: "", label: "All" }, ...years.map((y) => ({ value: y, label: y }))]} />
      </div>
      <p className={shared.count}>
        <span aria-live="polite">{shown.length} {shown.length === 1 ? "event" : "events"}</span>{" "}
        {filtered && <button type="button" className={shared.link} onClick={() => setQuery({ type: "", year: "" })}>Clear filters</button>}
      </p>
      <Group title="Upcoming" rows={upcoming} first empty={filtered ? "No upcoming events match these filters." : "Nothing is scheduled right now. New events appear here when they are published."} />
      <Group title="Past" rows={past} empty={filtered ? "No past events match these filters." : "Recaps and results appear here after the first event."} />
    </MotionConfig>
  );
}

function Group({ title, rows, empty, first }: { title: string; rows: EventRow[]; empty: string; first?: boolean }) {
  return (
    <motion.section layout="position" className={css.group} aria-label={`${title} events`}>
      <h2>{title}</h2>
      {rows.length === 0 && <p className={shared.empty}>{empty}</p>}
      <ul className={`${css.list} ${first ? css.upcoming : ""}`}>
        <AnimatePresence mode="popLayout" initial={false}>
          {rows.map((e) => (
            <motion.li key={e.slug} layout="position" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              transition={{ duration: 0.3, ease: [0.2, 0.7, 0.2, 1] }}>
              <Link href={`/events/${e.slug}`} className={css.event}>
                <time dateTime={e.iso} className={css.date}><span>{e.day}</span>{e.month} {e.year}</time>
                <span className={css.main}>
                  <span className={css.title}>{e.title}</span>
                  <span className={css.summary}>{e.summary}</span>
                </span>
                <span className={css.facts}>
                  <strong>{eventTypes[e.type]}</strong>
                  {!e.past && <span>{e.time}</span>}
                  {e.venue && <span>{e.venue}</span>}
                  {e.closes && <span>Register by {e.closes}</span>}
                  {e.sample && <span className={shared.tag}>Sample</span>}
                </span>
              </Link>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </motion.section>
  );
}

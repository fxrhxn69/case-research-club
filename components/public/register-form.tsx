"use client";
import { motion, MotionConfig } from "motion/react";
import Link from "next/link";
import { useActionState, useRef, useState } from "react";
import { register, type RegisterState } from "@/app/events/[event]/register/actions";
import { Field } from "@/components/field";
import { Submit } from "@/components/submit";
import { Outcome, Trap, useOutcomeFocus } from "./form-parts";
import shared from "./public.module.css";
import css from "./events.module.css";

type Props = { slug: string; teamMin: number; teamMax: number; left: number | null; closed: string; name?: string; email?: string };
type Mate = { id: number; name: string; email: string };

export function RegisterForm({ slug, teamMin, teamMax, left, closed, name, email }: Props) {
  const [state, action] = useActionState<RegisterState, FormData>(register, { ok: false, message: "" });
  const root = useOutcomeFocus<HTMLDivElement>(state);
  const nextId = useRef(teamMin);
  const addButton = useRef<HTMLButtonElement>(null);
  const [mates, setMates] = useState<Mate[]>(() => Array.from({ length: Math.max(0, teamMin - 1) }, (_, id) => ({ id, name: "", email: "" })));
  const edit = (id: number, patch: Partial<Mate>) => setMates((all) => all.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  const size = mates.length + 1;
  const limit = Math.min(teamMax, left ?? teamMax);

  if (state.done) {
    const d = state.done;
    return (
      <div ref={root} className={css.done}>
        <h2 tabIndex={-1} data-outcome>Your registration is in</h2>
        <p>The club has received it.{" "}
          {d.emailed ? <>We sent a confirmation to <strong>{d.email}</strong>. Check your spam folder if you cannot see it.</>
            : <>We could not send the confirmation email, but your registration is saved. Keep a note of the details below.</>}
        </p>
        <dl>
          <div><dt>Event</dt><dd>{d.title}</dd></div>
          <div><dt>Starts</dt><dd>{d.when}</dd></div>
          {d.team && <div><dt>Team</dt><dd>{d.team}</dd></div>}
          <div><dt>People</dt><dd>{d.people}</dd></div>
          <div><dt>Registered with</dt><dd>{d.email}</dd></div>
        </dl>
        <p>Need to change something? <Link href="/contact">Contact the club</Link>.</p>
        <div><Link href={`/events/${slug}`} className="button">Back to the event</Link></div>
      </div>
    );
  }
  // Checked after the confirmation, so taking the last place still shows it.
  if (closed) return <div className="notice"><p>{closed} <Link href="/events">See other events</Link>.</p></div>;

  return (
    <MotionConfig reducedMotion="user">
      <div ref={root}>
        <form action={action} className="form">
          <Outcome state={state} />
          <input type="hidden" name="slug" value={slug} />
          <input type="hidden" name="mates" value={mates.length} />
          <Trap />
          <Field name="name" label="Your full name" state={state} defaultValue={name} required autoComplete="name" maxLength={120} />
          <Field name="email" type="email" label="Email" hint="We send the confirmation here." state={state} defaultValue={email} required autoComplete="email" maxLength={254} />
          <Field name="phone" type="tel" label="Phone" hint="Never shown on the website." state={state} required autoComplete="tel" maxLength={20} />
          <Field name="institution" label="University or organisation" state={state} required autoComplete="organization" maxLength={160} />
          {teamMax > 1 && (
            <fieldset className={css.mates}>
              <legend>Your team</legend>
              <div>
                <p aria-live="polite">{size} of up to {teamMax} people, including you.{teamMin > 1 && ` You need at least ${teamMin}.`}</p>
                <div className={css.seats} aria-hidden="true">{Array.from({ length: teamMax }, (_, i) => <span key={i} className={i < size ? css.taken : undefined} />)}</div>
              </div>
              {mates.length > 0 && <Field name="teamName" label="Team name" state={state} required maxLength={80} />}
              {mates.map((m, i) => (
                <motion.div key={m.id} layout="position" className={css.mate} initial={m.id < teamMin - 1 ? false : { opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
                  <div className={css.mateHead}>
                    <span>Teammate {i + 1}</span>
                    {size > teamMin && (
                      <button type="button" className={shared.link} aria-label={`Remove teammate ${i + 1}`}
                        onClick={() => { setMates((all) => all.filter((x) => x.id !== m.id)); addButton.current?.focus(); }}>Remove</button>
                    )}
                  </div>
                  <div className={css.mateGrid}>
                    <MateInput name={`mateName${i}`} label="Name" value={m.name} maxLength={120} error={state.errors?.[`mateName${i}`]} onChange={(v) => edit(m.id, { name: v })} />
                    <MateInput name={`mateEmail${i}`} label="Email" type="email" value={m.email} maxLength={254} error={state.errors?.[`mateEmail${i}`]} onChange={(v) => edit(m.id, { email: v })} />
                  </div>
                </motion.div>
              ))}
              <div>
                <button ref={addButton} type="button" className="button outline" aria-disabled={size >= limit} style={size >= limit ? { opacity: 0.6, cursor: "not-allowed" } : undefined}
                  onClick={() => { if (size < limit) setMates((all) => [...all, { id: nextId.current++, name: "", email: "" }]); }}>
                  {size < limit ? "Add a teammate" : size >= teamMax ? "Your team is full" : "No more places left"}
                </button>
              </div>
            </fieldset>
          )}
          <p className="hint">
            We store these details to run the event.{teamMax > 1 && " Ask your teammates before you enter theirs."} Read how we <Link href="/policies#privacy">handle personal data</Link>.
          </p>
          <div><Submit pendingText="Registering…">{mates.length ? "Register team" : "Register"}</Submit></div>
        </form>
      </div>
    </MotionConfig>
  );
}

function MateInput({ name, label, value, error, type, maxLength, onChange }: {
  name: string; label: string; value: string; error?: string; type?: string; maxLength: number; onChange: (v: string) => void;
}) {
  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <input id={name} name={name} type={type} value={value} maxLength={maxLength} required autoComplete="off" onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? true : undefined} aria-describedby={error ? `${name}-error` : undefined} />
      {error && <p id={`${name}-error`} className="error">{error}</p>}
    </div>
  );
}

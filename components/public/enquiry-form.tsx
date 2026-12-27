"use client";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import Link from "next/link";
import { useActionState, useState } from "react";
import { sendEnquiry, type EnquiryState } from "@/app/contact/actions";
import { Field } from "@/components/field";
import { Submit } from "@/components/submit";
import { useQuery } from "./choices";
import { isTopic, relations, supports, topics, type Topic } from "./enquiry-topics";
import { Outcome, Trap, useOutcomeFocus } from "./form-parts";
import shared from "./public.module.css";
import css from "./contact.module.css";

type Person = { name?: string; email?: string };

/** Contact page: choosing a topic changes the questions. The topic lives in the URL, so it can be linked to. */
export function ContactForm(person: Person) {
  const [params, setQuery] = useQuery();
  const asked = params.get("topic");
  const topic: Topic = isTopic(asked) ? asked : "general";
  return (
    <div className={css.layout}>
      <nav aria-label="What is it about?">
        <h2>What is it about?</h2>
        <ul className={css.topics}>
          {(Object.keys(topics) as Topic[]).map((t) => (
            <li key={t}>
              <a href={`/contact?topic=${t}`} aria-current={t === topic ? "true" : undefined}
                onClick={(e) => { if (!e.metaKey && !e.ctrlKey && !e.shiftKey) { e.preventDefault(); setQuery({ topic: t }); } }}>
                {t === topic && <motion.span layoutId="topic" className={css.marker} transition={{ type: "spring", stiffness: 500, damping: 42 }} />}
                <strong>{topics[t].label}</strong><span>{topics[t].text}</span>
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <EnquiryForm topic={topic} {...person} />
    </div>
  );
}

/** Partner page: picking what to support fills in the enquiry. */
export function PartnerForm(person: Person) {
  const [picked, setPicked] = useState<string[]>([]);
  const toggle = (name: string) => setPicked((p) => (p.includes(name) ? p.filter((x) => x !== name) : [...p, name]));
  return (
    <>
      <h2>What you can support</h2>
      <p className="lead" style={{ marginTop: "1rem" }}>Choose what interests you and it goes into your enquiry. We agree the details with each partner.</p>
      <ul className={css.supports}>
        {supports.map((s) => (
          <li key={s.name}>
            <button type="button" aria-pressed={picked.includes(s.name)} onClick={() => toggle(s.name)}>
              <strong>{s.name}</strong><span>{s.text}</span>
              <span className={css.pick}>{picked.includes(s.name) ? "Added" : "Add to enquiry"}</span>
            </button>
          </li>
        ))}
      </ul>
      <div className={css.partner} id="enquire">
        <div>
          <h2>Start a conversation</h2>
          <p className="lead" style={{ marginTop: "1rem" }} aria-live="polite">{picked.length ? `You are asking about: ${picked.join(", ").toLowerCase()}.` : "You can also write to us without choosing anything above."}</p>
        </div>
        <EnquiryForm topic="sponsorship" interest={picked.join(", ")} {...person} />
      </div>
    </>
  );
}

function EnquiryForm({ topic, interest, name, email }: Person & { topic: Topic; interest?: string }) {
  const [round, setRound] = useState(0);
  return <EnquiryRound key={round} topic={topic} interest={interest} name={name} email={email} again={() => setRound(round + 1)} />;
}

function EnquiryRound({ topic, interest, name, email, again }: Person & { topic: Topic; interest?: string; again: () => void }) {
  const [state, action] = useActionState<EnquiryState, FormData>(sendEnquiry, { ok: false, message: "" });
  const root = useOutcomeFocus<HTMLDivElement>(state);
  const t = topics[topic];
  if (state.ok) return (
    <div ref={root} className={css.sent}>
      <h2 tabIndex={-1} data-outcome>We have your message</h2>
      <p>It is saved for the club&rsquo;s executives to read. They will reply to <strong>{state.sentTo}</strong>, so check that the address is right. We do not send an automatic email.</p>
      <div><button type="button" className="button outline" onClick={again}>Send another message</button></div>
    </div>
  );
  return (
    <MotionConfig reducedMotion="user">
      <div ref={root}>
        <form action={action} className="form">
          <Outcome state={state} />
          <input type="hidden" name="topic" value={topic} />
          {interest !== undefined && <input type="hidden" name="interest" value={interest} />}
          <Trap />
          <AnimatePresence mode="popLayout" initial={false}>
            {(topic === "membership" || topic === "takedown" || topic === "media") && (
              <motion.div key={topic} className={css.adapt} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0 } }} transition={{ duration: 0.2 }}>
                {topic === "membership" && <p className="notice">Most answers are on the <Link href="/join">join page</Link>, including how approval works.</p>}
                {topic === "takedown" && (
                  <>
                    <Field name="link" label="Address of the page" hint="Copy it from your browser, for example https://…" state={state} required maxLength={500} />
                    <Field name="relation" label="Your connection to it" state={state} required options={[{ value: "", label: "Choose one" }, ...relations.map((r) => ({ value: r, label: r }))]} />
                  </>
                )}
                {topic === "media" && <Field name="deadline" label="Your deadline" state={state} maxLength={80} />}
              </motion.div>
            )}
          </AnimatePresence>
          {t.organisation && <Field name="organisation" label={t.organisation} state={state} required={t.needsOrganisation} autoComplete="organization" maxLength={160} />}
          {/* Stays mounted when the topic changes, so nobody loses what they typed. */}
          <Field name="message" label={t.message} state={state} required rows={6} maxLength={4000} />
          <Field name="name" label="Your name" state={state} defaultValue={name} required autoComplete="name" maxLength={120} />
          <Field name="email" type="email" label="Email" hint="We reply to this address." state={state} defaultValue={email} required autoComplete="email" maxLength={254} />
          <p className="hint">Do not include passwords or confidential files. Read how we <Link href="/policies#privacy">handle personal data</Link>.</p>
          <div><Submit pendingText="Sending…">Send message</Submit></div>
        </form>
      </div>
    </MotionConfig>
  );
}

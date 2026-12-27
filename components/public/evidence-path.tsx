"use client";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { useState } from "react";
import css from "./about.module.css";

// A fictional example, labelled as such on screen.
type Group = "Demand" | "Service" | "Money";
const facts: { text: string; group?: Group; key?: boolean }[] = [
  { text: "Lunch is 400 of the day's 600 meals", group: "Demand" },
  { text: "The walls were repainted last year" },
  { text: "Two counters are open all day", group: "Service" },
  { text: "The queue passes the door at 1:10", group: "Demand", key: true },
  { text: "A third counter costs 45,000 taka a month", group: "Money" },
  { text: "Staff wear blue aprons" },
  { text: "Nearly all lunches sell between 1:00 and 1:40", group: "Demand", key: true },
  { text: "Counters are quiet after 2:00", group: "Service", key: true },
  { text: "Each meal earns 25 taka", group: "Money" },
];
const steps = [
  { name: "Fragmented data", text: "A case starts as a pile of facts. Some matter, some do not, and nothing says which is which." },
  { name: "Evidence", text: "Drop what does not bear on the question. Group the rest by what it can tell you." },
  { name: "Clear insight", text: "Look across the groups for the one pattern that explains the problem." },
  { name: "Actionable solution", text: "Turn the insight into something a manager could start on Monday, and say how you would know it worked." },
];

export function EvidencePath() {
  const [step, setStep] = useState(0);
  const groups: (Group | "")[] = step === 0 ? [""] : ["Demand", "Service", "Money"];
  return (
    <MotionConfig reducedMotion="user" transition={{ type: "spring", stiffness: 260, damping: 32 }}>
      <div className={css.path}>
        <ol className={css.steps}>
          {steps.map((s, i) => (
            <li key={s.name}>
              <button type="button" aria-current={i === step ? "step" : undefined} data-past={i < step} onClick={() => setStep(i)}>
                <span className={css.number}>{i + 1}</span>{s.name}
              </button>
            </li>
          ))}
        </ol>
        <div className={css.board}>
          <p className={css.caption}>Fictional example: a canteen busy at lunch still loses money</p>
          <p className={css.explain} aria-live="polite">{steps[step].text}</p>
          <div className={css.groups} data-step={step}>
            {groups.map((g) => (
              <div key={g || "all"}>
                {g && <h3>{g}</h3>}
                <ul>
                  {facts.filter((f) => !g || f.group === g).map((f) => (
                    <motion.li key={f.text} layoutId={f.text} className={css.fact} data-key={step >= 2 && !!f.key} data-dim={step >= 2 && !f.key}>{f.text}</motion.li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <AnimatePresence mode="popLayout" initial={false}>
            {step >= 2 && (
              <motion.p key="insight" layout="position" className={step === 2 ? css.insight : css.insightPast} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                The canteen is short of capacity for 40 minutes a day, not all day.
              </motion.p>
            )}
            {step === 3 && (
              <motion.p key="action" layout="position" className={css.insight} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                Do not pay for a third counter yet. Take lunch orders before 1:00 for two weeks and compare the queue at 1:10.
              </motion.p>
            )}
          </AnimatePresence>
          <div className={css.moves}>
            <button type="button" className="button" onClick={() => setStep((step + 1) % steps.length)}>{step === steps.length - 1 ? "Start again" : `Next: ${steps[step + 1].name.toLowerCase()}`}</button>
          </div>
        </div>
      </div>
    </MotionConfig>
  );
}

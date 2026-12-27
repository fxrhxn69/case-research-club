"use client";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { useState } from "react";
import s from "./ui.module.css";

const choices = [
  { q: "How much would the counter cost?", a: "Good to know, but not first.", more: "It costs 45,000 taka a month. A meal earns 25 taka after ingredients, so it needs 1,800 extra meals a month to pay for itself. You still do not know whether those customers exist." },
  { q: "When does the queue form?", a: "This is the question that opens the case.", more: "Only between 1:00 and 1:40. The canteen is quiet for the rest of the day, so a counter that is staffed all day fixes a 40-minute problem at a full-day price." },
  { q: "What do rival canteens charge?", a: "A reasonable check, but the evidence points elsewhere.", more: "Students leave when the queue passes the door. If price were the reason, they would stay away at every hour, not only at lunch." },
];
/** Lets a visitor try the first step of the club's sample case. */
export function Taster() {
  const [pick, setPick] = useState<number | null>(null);
  return (
    <MotionConfig reducedMotion="user">
      <section className={s.taster}>
        <div>
          <p className="sample">Sample case about a fictional business</p>
          <h2>What would you ask first?</h2>
          <p>A university canteen serves 400 lunches a day, but students leave when the queue passes the door. The manager wants to open a third counter.</p>
          <div className={s.reply} aria-live="polite">
            <AnimatePresence mode="wait" initial={false}>
              {pick !== null && (
                <motion.div key={pick} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
                  <p><strong>{choices[pick].a}</strong></p><p>{choices[pick].more}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
        <div className={s.choices} role="group" aria-label="Choose your first question">
          {choices.map((c, i) => <button key={c.q} type="button" aria-pressed={pick === i} onClick={() => setPick(i)}>{c.q}</button>)}
        </div>
      </section>
    </MotionConfig>
  );
}

"use client";
import { motion, useScroll } from "motion/react";
import { useRef } from "react";
import s from "./journey.module.css";

const steps = [
  ["Sign up", "Use any email address. You get the full competition calendar and the beginner resources straight away."],
  ["Apply for membership", "Give us your student ID, department and batch. An executive checks every application."],
  ["Practise on real material", "Open the cases we have permission to share, along with decks and recordings, and get feedback on your own answers."],
  ["Publish your thinking", "Write a case study. Once an executive has reviewed it, it goes on this site under your name."],
];

export function Journey() {
  const ref = useRef<HTMLOListElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 75%", "end 60%"] });
  return (
    <ol ref={ref} className={s.root}>
      <motion.span aria-hidden="true" className={s.line} style={{ scaleY: scrollYProgress }} />
      {steps.map(([title, text], i) => (
        <li key={title}><span className={s.n} aria-hidden="true">{i + 1}</span><div><h3>{title}</h3><p>{text}</p></div></li>
      ))}
    </ol>
  );
}

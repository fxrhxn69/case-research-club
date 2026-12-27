"use client";
// Edge-aware hover fill adapted from React Bits "FlowingMenu" (reactbits.dev), without the marquee.
import Link from "next/link";
import { useRef } from "react";
import s from "./study-rows.module.css";

export type StudyRow = { slug: string; title: string; summary: string; insight: string; topic: string; author: string; sample: boolean };

function Row({ study }: { study: StudyRow }) {
  const cover = useRef<HTMLSpanElement>(null);
  const run = (show: boolean, fromTop: boolean) => {
    const away = fromTop ? "inset(0 0 100% 0)" : "inset(100% 0 0 0)";
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    cover.current?.animate([{ clipPath: show ? away : "inset(0)" }, { clipPath: show ? "inset(0)" : away }],
      { duration: reduce ? 0 : 320, easing: "cubic-bezier(.2,.7,.2,1)", fill: "forwards" });
  };
  const top = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    return e.clientY < r.top + r.height / 2;
  };
  return (
    <li>
      <Link href={`/case-studies/${study.slug}`} className={s.row}
        onPointerEnter={(e) => e.pointerType === "mouse" && run(true, top(e))} onPointerLeave={(e) => e.pointerType === "mouse" && run(false, top(e))}
        onFocus={(e) => e.currentTarget.matches(":focus-visible") && run(true, true)} onBlur={() => run(false, true)}>
        <span className={s.topic}>{study.topic}</span>
        <span>
          <span className={s.title}>{study.title}</span>
          <span className={s.summary}>{study.summary}</span>
        </span>
        <span className={s.by}>{study.author}{study.sample && <span className="sample">Sample</span>}</span>
        <span ref={cover} className={s.cover} aria-hidden="true"><span>{study.insight}</span></span>
      </Link>
    </li>
  );
}

export const StudyRows = ({ studies }: { studies: StudyRow[] }) => (
  <ul className={s.list}>{studies.map((x) => <Row key={x.slug} study={x} />)}</ul>
);

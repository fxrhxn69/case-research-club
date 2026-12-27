"use client";
import { useState } from "react";
import s from "./ask-demo.module.css";

// Written by hand to show the format. The sources are the sample items in the casebank.
const examples = [
  {
    q: "How do I find the bottleneck in a process?",
    a: [
      { text: "Look for the place where work piles up.", src: 0 },
      { text: "Time each step during the busiest period, because a daily average hides the problem.", src: 0 },
      { text: "In the canteen case, the queue only forms between 1:00 and 1:40.", src: 1 },
    ],
    sources: ["Session: finding the bottleneck", "Deck: canteen queue recommendation"],
  },
  {
    q: "How do I start a case about falling profit?",
    a: [
      { text: "Write the question as one sentence, then split it into revenue and cost.", src: 0 },
      { text: "Split revenue again into price and volume, and stop when you can test a branch with evidence.", src: 0 },
      { text: "In the canteen case, that points to volume at lunch.", src: 1 },
    ],
    sources: ["Issue trees in ten minutes", "Case: the canteen queue"],
  },
  {
    q: "How do I size a market with no data?",
    a: [
      { text: "Start with a population and narrow it by who has the need, who can be reached and who would pay.", src: 0 },
      { text: "Multiply by how often they buy and what they spend.", src: 0 },
      { text: "Check the answer from a second direction, such as the number of shops and their daily sales.", src: 0 },
    ],
    sources: ["Market sizing without panic"],
  },
];

export function AskDemo() {
  const [n, setN] = useState(0);
  const [src, setSrc] = useState<number | null>(null);
  const ex = examples[n];
  return (
    <div className={s.root}>
      <p className={s.label}>Example answers, written by hand from sample material. Pick a question.</p>
      <ul className={s.questions}>
        {examples.map((e, i) => (
          <li key={e.q}><button type="button" aria-pressed={i === n} onClick={() => { setN(i); setSrc(null); }}>{e.q}</button></li>
        ))}
      </ul>
      <div className={s.paper}>
        <div aria-live="polite" key={n} className={s.answer} data-tracing={src !== null || undefined}>
          {ex.a.map((x, i) => (
            <span key={x.text} data-lit={src === x.src || undefined} style={{ animationDelay: `${i * 140}ms` }}>{x.text}{" "}</span>
          ))}
        </div>
        <div className={s.sources}>
          <p>Where this comes from</p>
          <ul>
            {ex.sources.map((name, i) => (
              <li key={name}>
                <button type="button" aria-pressed={src === i} onClick={() => setSrc(src === i ? null : i)}
                  onPointerEnter={(e) => e.pointerType === "mouse" && setSrc(i)} onPointerLeave={(e) => e.pointerType === "mouse" && setSrc(null)}>
                  {name}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

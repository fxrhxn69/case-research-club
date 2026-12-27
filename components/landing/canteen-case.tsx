"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import s from "./canteen-case.module.css";

const evidence = [
  { id: "clock", ask: "When does the queue form?", found: "Between 1:00 and 1:40. Lunch brings in 400 students in 40 minutes, which is 10 every minute. The two counters keep up with that, and no more." },
  { id: "counter", ask: "What happens at the counter?", found: "Each student takes 12 seconds. Handing over the food takes 4. Paying and finding change takes the other 8." },
  { id: "cost", ask: "What would a third counter cost?", found: "45,000 taka a month. A meal sells for 80 and costs 55 to make, so it takes 1,800 extra meals a month to break even." },
  { id: "menu", ask: "What do students say about the food?", found: "Most of them like it. A few would like more choice." },
] as const;

const options = [
  { id: "third", label: "Open a third counter", rate: 15, reply: "It would help, but you would be paying for it all month. A third counter serves 15 students a minute and has to sell 1,800 extra meals before it earns anything." },
  { id: "prepay", label: "Sell prepaid meal tokens before lunch", rate: 30, reply: "That is the strongest answer. With payment out of the way, each student takes 4 seconds. The same two counters can serve 30 a minute, with no new counter to pay for." },
  { id: "price", label: "Cut the price of lunch", rate: 10, reply: "That makes things worse. Students leave because of the wait, so a cheaper meal brings more people to a queue that still moves at 10 a minute." },
] as const;

function Rate({ label, rate, best }: { label: string; rate: number; best?: boolean }) {
  return (
    <div className={s.rate} data-best={best || undefined}>
      <p><span>{label}</span><strong>{rate} a minute</strong></p>
      <div className={s.bars} aria-hidden="true">
        {Array.from({ length: 30 }, (_, i) => <i key={i} data-on={i < rate || undefined} style={{ transitionDelay: `${i * 14}ms` }} />)}
      </div>
    </div>
  );
}

export function CanteenCase() {
  const [opened, setOpened] = useState<string[]>([]);
  const [choice, setChoice] = useState<string | null>(null);
  const result = useRef<HTMLHeadingElement>(null);
  const start = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  useEffect(() => {
    if (choice) { moved.current = true; result.current?.focus(); }
    else if (moved.current) start.current?.focus();
  }, [choice]);

  const left = 2 - opened.length;
  const answer = options.find((o) => o.id === choice);

  return (
    <section id="case" className={s.root} aria-labelledby="case-title">
      <div className={`wrap ${s.grid}`}>
        <div className={s.brief}>
          <h2 id="case-title" ref={start} tabIndex={-1}>The canteen that lost its queue</h2>
          <p className="sample">A fictional case. It takes about a minute.</p>
          <p className={s.story}>
            A university canteen is full every lunchtime, and it still loses money. Students join the queue, see how long it is and walk
            away. The manager wants to open a third counter.
          </p>
          <p className={s.story}>What would you tell her?</p>
          <div className={s.rates}>
            <h3>Students served</h3>
            <Rate label="Today" rate={10} />
            {answer && options.map((o) => <Rate key={o.id} label={o.label} rate={o.rate} best={o.id === "prepay"} />)}
          </div>
        </div>

        <div className={s.play}>
          <h3>1. Choose two pieces of evidence</h3>
          <p className={s.status} aria-live="polite">
            {answer ? "All four are open now." : left === 2 ? "You have time to check two of the four." : left === 1 ? "One more." : "That is all you have time for. Now decide."}
          </p>
          <ul className={s.evidence}>
            {evidence.map((e) => {
              const isOpen = opened.includes(e.id) || !!answer;
              const blocked = !isOpen && left === 0;
              return (
                <li key={e.id} data-open={isOpen || undefined} data-blocked={blocked || undefined}>
                  <button type="button" aria-expanded={isOpen} aria-controls={`ev-${e.id}`} aria-disabled={isOpen || blocked}
                    onClick={() => !isOpen && !blocked && setOpened([...opened, e.id])}>
                    {e.ask}
                  </button>
                  <div className={s.found} id={`ev-${e.id}`} inert={!isOpen}><p>{e.found}</p></div>
                </li>
              );
            })}
          </ul>

          <h3 className={s.second}>2. Make your recommendation</h3>
          {!answer ? (
            <>
              <ul className={s.options}>
                {options.map((o) => (
                  <li key={o.id}><button type="button" disabled={left > 0} onClick={() => setChoice(o.id)}>{o.label}</button></li>
                ))}
              </ul>
              {left > 0 && <p className={s.status}>Opens once you have checked two pieces of evidence.</p>}
            </>
          ) : (
            <div className={s.result}>
              <h4 ref={result} tabIndex={-1}>You chose: {answer.label.toLowerCase()}</h4>
              <p>{answer.reply}</p>
              <p>
                {opened.includes("counter")
                  ? "You opened the evidence that settles it: what happens at the counter."
                  : "The evidence that settles it was one you left closed: what happens at the counter."}
              </p>
              <p className={s.insight}>The food takes 4 seconds. Finding change takes 8.</p>
              <div className="actions">
                <Link href="/join" className="button">Join and solve the next one</Link>
                <button type="button" className={s.again} onClick={() => { setChoice(null); setOpened([]); }}>Try it again</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

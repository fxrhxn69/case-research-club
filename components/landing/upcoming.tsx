"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import s from "./upcoming.module.css";

export type UpcomingItem = {
  key: string; href: string; title: string; detail: string; sample: boolean;
  label: string; // what the date means, e.g. "Registration closes"
  iso: string; day: string; full: string;
};

const pad = (n: number) => String(n).padStart(2, "0");

/** Counts down to the nearest date. Pointing at or focusing another row counts down to that one instead. */
export function Upcoming({ items }: { items: UpcomingItem[] }) {
  const [active, setActive] = useState(0);
  const [now, setNow] = useState<number | null>(null); // null on the server and first render, so the markup matches
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, []);

  const item = items[active] ?? items[0];
  const s_ = now === null ? null : Math.max(0, Math.floor((Date.parse(item.iso) - now) / 1000));
  const parts: [string, string][] = [
    ["days", s_ === null ? "–" : String(Math.floor(s_ / 86400))],
    ["hours", s_ === null ? "–" : pad(Math.floor(s_ / 3600) % 24)],
    ["minutes", s_ === null ? "–" : pad(Math.floor(s_ / 60) % 60)],
    ["seconds", s_ === null ? "–" : pad(s_ % 60)],
  ];

  return (
    <div className={s.root}>
      <div className={s.clock}>
        <p className={s.label}>{item.label} in</p>
        <div role="timer" aria-live="off" className={s.digits}>
          {parts.map(([unit, value]) => (
            <span key={unit} className={s.part}><b key={value}>{value}</b> <span>{unit}</span></span>
          ))}
        </div>
        <p className={s.for}><strong>{item.title}</strong><br />{item.full}</p>
      </div>
      <ol className={s.list} onPointerLeave={() => setActive(0)}>
        {items.map((it, i) => (
          <li key={it.key} data-active={i === active || undefined}>
            <Link href={it.href} onPointerEnter={(e) => e.pointerType === "mouse" && setActive(i)} onFocus={() => setActive(i)}>
              <time dateTime={it.iso}>{it.day}</time>
              <span>
                <strong>{it.title}</strong>
                <span className={s.detail}>{it.detail}</span>
              </span>
              {it.sample && <span className="sample">Sample</span>}
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}

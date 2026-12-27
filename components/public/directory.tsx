"use client";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import Link from "next/link";
import { useDeferredValue, useState } from "react";
import { Choices, useQuery } from "./choices";
import { Portrait } from "./portrait";
import shared from "./public.module.css";
import css from "./people.module.css";

export type DirectoryRow = { key: number; slug: string | null; name: string; alumni: boolean; department: string | null; batch: string | null; skills: string[]; photo: string | null };

export function Directory({ people }: { people: DirectoryRow[] }) {
  const [params, setQuery] = useQuery();
  const [text, setText] = useState(params.get("q") ?? "");
  const words = useDeferredValue(text).toLowerCase().split(/\s+/).filter(Boolean);
  const kind = params.get("kind") === "alumni" ? "alumni" : params.get("kind") === "members" ? "members" : "";
  const shown = people.filter((p) => {
    if (kind && p.alumni !== (kind === "alumni")) return false;
    const hay = [p.name, p.department, p.batch, ...p.skills].join(" ").toLowerCase();
    return words.every((w) => hay.includes(w));
  });
  const search = (q: string) => { setText(q); setQuery({ q: q.trim().slice(0, 100) }); };
  return (
    <MotionConfig reducedMotion="user">
      <div className={css.search}>
        <div className="field">
          <label htmlFor="q">Search the directory</label>
          <input id="q" type="search" value={text} maxLength={100} placeholder="Name, department, batch or skill" onChange={(e) => search(e.target.value)} />
        </div>
        <Choices label="Show" value={kind} onChange={(v) => setQuery({ kind: v })}
          options={[{ value: "", label: "Everyone" }, { value: "members", label: "Members" }, { value: "alumni", label: "Alumni" }]} />
      </div>
      <p className={shared.count} aria-live="polite">{shown.length} {shown.length === 1 ? "person" : "people"}</p>
      {shown.length === 0 && (
        <div className={shared.empty}>
          <strong>Nobody matches that search</strong>Members choose whether to appear here, so some may not be listed.{" "}
          <button type="button" className={shared.link} onClick={() => { setText(""); setQuery({ q: "", kind: "" }); }}>Show everyone</button>
        </div>
      )}
      <ul className={css.directory}>
        <AnimatePresence mode="popLayout" initial={false}>
          {shown.map((p) => (
            <motion.li key={p.key} layout="position" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
              <Portrait name={p.name} photo={p.photo} className={css.small} />
              <div>
                {p.slug ? <Link href={`/people/${p.slug}`} className={css.rowName}>{p.name}</Link> : <span className={css.rowName}>{p.name}</span>}
                <p>{[p.alumni ? "Alumni" : "Member", p.department, p.batch && `Batch ${p.batch}`].filter(Boolean).join(", ")}</p>
                {p.skills.length > 0 && (
                  <p className={css.skills}>{p.skills.slice(0, 6).map((s) => <button key={s} type="button" onClick={() => search(s)} aria-label={`Search for ${s}`}>{s}</button>)}</p>
                )}
              </div>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </MotionConfig>
  );
}

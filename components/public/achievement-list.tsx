"use client";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { Choices, useQuery } from "./choices";
import shared from "./public.module.css";
import css from "./achievements.module.css";

export type AchievementRow = { id: string; competition: string; placement: string; year: number; team: string[]; description: string | null; sample: boolean };

export function AchievementList({ rows }: { rows: AchievementRow[] }) {
  const [params, setQuery] = useQuery();
  const years = [...new Set(rows.map((r) => String(r.year)))];
  const year = years.find((y) => y === params.get("year")) ?? "";
  return (
    <MotionConfig reducedMotion="user">
      {years.length > 1 && (
        <div className={shared.filters}>
          <Choices label="Year" value={year} onChange={(v) => setQuery({ year: v })} options={[{ value: "", label: "All" }, ...years.map((y) => ({ value: y, label: y }))]} />
        </div>
      )}
      <AnimatePresence mode="popLayout" initial={false}>
        {years.filter((y) => !year || y === year).map((y) => (
          <motion.section key={y} layout="position" className={css.year} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
            <h2>{y}</h2>
            <ul className={shared.rows}>
              {rows.filter((r) => String(r.year) === y).map((r) => (
                <li key={r.id} className={css.row}>
                  <strong>{r.placement}</strong>
                  <div>
                    <h3>{r.competition}</h3>
                    {r.team.length > 0 && <p>{r.team.join(", ")}</p>}
                    {r.description && <p>{r.description}</p>}
                    {r.sample && <p><span className={shared.tag}>Sample</span></p>}
                  </div>
                </li>
              ))}
            </ul>
          </motion.section>
        ))}
      </AnimatePresence>
    </MotionConfig>
  );
}

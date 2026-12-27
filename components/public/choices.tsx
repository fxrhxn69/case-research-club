"use client";
import { motion } from "motion/react";
import { usePathname, useSearchParams } from "next/navigation";
import css from "./public.module.css";

/** Reads filters from the URL and writes them back without a page load. Empty values are removed. */
export function useQuery() {
  const params = useSearchParams();
  const path = usePathname();
  const set = (patch: Record<string, string>) => {
    const next = new URLSearchParams(window.location.search);
    for (const [k, v] of Object.entries(patch)) v ? next.set(k, v) : next.delete(k);
    window.history.replaceState(null, "", next.size ? `${path}?${next}` : path);
  };
  return [params, set] as const;
}

type Props = { label: string; options: { value: string; label: string }[]; value: string; onChange: (value: string) => void };
/** One choice from a short list. The filled block slides to the choice, after 21st.dev "Animated Tabs" (@kuratlielia). */
export function Choices({ label, options, value, onChange }: Props) {
  return (
    <div className={css.choices} role="group" aria-label={label}>
      <span className={css.choicesLabel} aria-hidden="true">{label}</span>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          {o.value === value && <motion.span layoutId={`choice-${label}`} className={css.choiceFill} transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
          <span>{o.label}</span>
        </button>
      ))}
    </div>
  );
}

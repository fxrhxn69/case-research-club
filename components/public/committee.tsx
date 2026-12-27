"use client";
import { AnimatePresence, motion, MotionConfig, useMotionValue, useReducedMotion, useSpring } from "motion/react";
import Link from "next/link";
import { useId, useState } from "react";
import { Choices, useQuery } from "./choices";
import { Portrait } from "./portrait";
import shared from "./public.module.css";
import css from "./people.module.css";

export type Person = { slug: string; name: string; position: string; department: string | null; term: string; photo: string | null; linkedin: string | null; bio: string | null; sample: boolean };

/** `terms` runs newest first. The first one is the current committee. */
export function Committee({ people, terms, hasCurrent }: { people: Person[]; terms: string[]; hasCurrent: boolean }) {
  const [params, setQuery] = useQuery();
  const term = terms.find((t) => t === params.get("term")) ?? terms[0];
  const shown = people.filter((p) => p.term === term);
  return (
    <MotionConfig reducedMotion="user">
      {terms.length > 1 && (
        <div className={shared.filters}>
          <Choices label="Term" value={term} onChange={(t) => setQuery({ term: t === terms[0] ? "" : t })} options={terms.map((t) => ({ value: t, label: t }))} />
        </div>
      )}
      <h2 className={css.term}>{hasCurrent && term === terms[0] ? "Executive committee" : "Past committee"}, {term.charAt(0).toLowerCase() + term.slice(1)}</h2>
      <ul className={css.cards}>
        <AnimatePresence mode="popLayout" initial={false}>
          {shown.map((p, i) => (
            <motion.li key={p.slug} layout="position" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              transition={{ duration: 0.35, delay: Math.min(i, 6) * 0.04, ease: [0.2, 0.7, 0.2, 1] }}>
              <Card person={p} />
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </MotionConfig>
  );
}

/** The tilt follows React Bits "Tilted Card" (reactbits.dev). The photo, name and biography layout follows 21st.dev "Team Member Card" (@Shatlyk1011). */
function Card({ person: p }: { person: Person }) {
  const id = useId();
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(false);
  const spring = { stiffness: 220, damping: 22 };
  const rotateX = useSpring(useMotionValue(0), spring);
  const rotateY = useSpring(useMotionValue(0), spring);
  return (
    <article className={css.card}>
      <Link href={`/people/${p.slug}`} className={css.cardLink}
        onPointerMove={(e) => {
          if (reduce || e.pointerType !== "mouse") return;
          const r = e.currentTarget.getBoundingClientRect();
          rotateY.set(((e.clientX - r.left) / r.width - 0.5) * 10);
          rotateX.set(((e.clientY - r.top) / r.height - 0.5) * -10);
        }}
        onPointerLeave={() => { rotateX.set(0); rotateY.set(0); }}>
        <motion.span className={css.tilt} style={{ rotateX, rotateY }}><Portrait name={p.name} photo={p.photo} /></motion.span>
        <span className={css.name}>{p.name}</span>
      </Link>
      <p className={css.position}>{p.position}</p>
      {p.department && <p>{p.department}</p>}
      {p.sample && <p><span className={shared.tag}>Sample</span></p>}
      {(p.bio || p.linkedin) && (
        <>
          <button type="button" className={shared.link} aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
            {open ? "Show less" : "Quick look"}<span className={css.hidden}> about {p.name}</span>
          </button>
          <div id={id} className={css.reveal} data-open={open} inert={!open}>
            <div>
              {p.bio && <p className={css.bio}>{p.bio}</p>}
              {p.linkedin && <a href={p.linkedin} className="text-link" target="_blank" rel="noopener noreferrer nofollow">LinkedIn<span className={css.hidden}> profile of {p.name}, opens in a new tab</span></a>}
            </div>
          </div>
        </>
      )}
    </article>
  );
}

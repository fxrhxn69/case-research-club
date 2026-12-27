"use client";
// Behaviour follows Animated List from React Bits (reactbits.dev): rows move to their new place when the list changes.
import { AnimatePresence, MotionConfig, motion } from "motion/react";

export function AnimatedList({ items, className }: { items: { id: string; node: React.ReactNode }[]; className?: string }) {
  return (
    <MotionConfig reducedMotion="user">
      <ul className={className} style={{ position: "relative" }}>
        <AnimatePresence initial={false} mode="popLayout">
          {items.map(({ id, node }) => (
            <motion.li key={id} layout="position" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              transition={{ duration: 0.28, ease: [0.2, 0.7, 0.2, 1] }}>{node}</motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </MotionConfig>
  );
}

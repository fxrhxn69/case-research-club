"use client";
import { MotionConfig, motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import s from "./ui.module.css";

export function Subnav({ member }: { member: boolean }) {
  const path = usePathname();
  const links = [["Cases", "/casebank"], ["Resources", "/casebank/resources"], ["Sessions", "/casebank/sessions"],
    ...(member ? [["Ask", "/casebank/ask"], ["Practice", "/casebank/practice"], ["Contribute", "/casebank/contribute"]] : [])];
  const current = links.slice(1).find(([, href]) => path.startsWith(href))?.[1] ?? "/casebank";
  return (
    <MotionConfig reducedMotion="user">
      <nav className={s.subnav} aria-label="Casebank">
        <ul className="wrap">
          {links.map(([label, href]) => (
            <li key={href}>
              <Link href={href} aria-current={current === href ? "page" : undefined}>
                {label}{current === href && <motion.span layoutId="casebank-tab" className={s.underline} />}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </MotionConfig>
  );
}

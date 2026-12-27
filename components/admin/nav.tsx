"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import c from "./admin.module.css";

export function AdminNav({ items }: { items: { href: string; label: string; count?: number }[] }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const isCurrent = (href: string) => (href === "/admin" ? path === href : path === href || path.startsWith(`${href}/`));
  return (
    <nav className={c.side} aria-label="Admin" onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>
      <button type="button" className={c.toggle} aria-expanded={open} aria-controls="admin-nav" onClick={() => setOpen(!open)}>
        <span>Admin: {items.find((i) => isCurrent(i.href))?.label ?? "Overview"}</span><span>{open ? "Close" : "Sections"}</span>
      </button>
      <ul id="admin-nav" data-open={open}>
        {items.map((i) => (
          <li key={i.href}>
            <Link href={i.href} aria-current={isCurrent(i.href) ? "page" : undefined} onClick={() => setOpen(false)}>
              {i.label}{!!i.count && <span className={c.count}>{i.count}<span className={c.srOnly}> waiting</span></span>}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

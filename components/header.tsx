"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const links = [
  ["Events", "/events"],
  ["Competitions", "/competitions"],
  ["Casebank", "/casebank"],
  ["Case studies", "/case-studies"],
  ["People", "/people"],
  ["About", "/about"],
];

export function Header({ user }: { user: { admin: boolean } | null }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <header className="header" onKeyDown={(e) => e.key === "Escape" && close()}>
      <div className="wrap header-row">
        <Link href="/" onClick={close} className="logo">
          <img src="/brand/crc-logo.svg" alt="Case Research Club home" width={176} height={40} />
        </Link>
        <button className="menu-button" aria-expanded={open} aria-controls="site-nav" onClick={() => setOpen(!open)}>
          {open ? "Close" : "Menu"}
        </button>
        <nav id="site-nav" className={open ? "nav open" : "nav"} aria-label="Main">
          {links.map(([label, href]) => (
            <Link key={href} href={href} onClick={close} aria-current={path.startsWith(href) ? "page" : undefined}>
              {label}
            </Link>
          ))}
          {user?.admin && <Link href="/admin" onClick={close}>Admin</Link>}
          {user ? (
            <Link href="/dashboard" onClick={close} className="button small">Dashboard</Link>
          ) : (
            <>
              <Link href="/login" onClick={close}>Log in</Link>
              <Link href="/join" onClick={close} className="button small">Join</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

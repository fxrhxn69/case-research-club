"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import c from "./account.module.css";

const tabs = [["Overview", "/dashboard"], ["Activity", "/dashboard/activity"], ["Profile", "/dashboard/profile"]];
export function AccountNav() {
  const path = usePathname();
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");
  async function signOut() {
    setState("busy");
    const result = await authClient.signOut().catch(() => null);
    if (!result || result.error) return setState("failed");
    window.location.assign("/");
  }
  return (
    <nav className={c.tabs} aria-label="Your account">
      <div>{tabs.map(([label, href]) => <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>{label}</Link>)}</div>
      <button type="button" className={c.small} disabled={state === "busy"} onClick={signOut}>{state === "busy" ? "Signing out…" : "Sign out"}</button>
      <span role="status" className="error">{state === "failed" && "You are still signed in. Try again."}</span>
    </nav>
  );
}

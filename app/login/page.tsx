import type { Metadata } from "next";
import { redirect } from "next/navigation";
import c from "@/components/account/account.module.css";
import { AuthForm } from "@/components/account/auth-form";
import { safeNext } from "@/components/account/safe-next";
import { accountsOpen } from "@/lib/auth";
import { getUser } from "@/lib/session";

export const metadata: Metadata = { title: "Log in or sign up" };
export default async function Login({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { next, mode, error } = await searchParams;
  const to = safeNext(next);
  if (await getUser()) redirect(to);
  return (
    <div className={`wrap page ${c.auth}`}>
      <div className={c.intro}>
        <h1>Your place in the club</h1>
        <p className="lead">One account for competitions, events and the casebank.</p>
        {!accountsOpen() && <p className="notice">New accounts are not open yet, and password emails cannot be sent. Existing accounts can log in.</p>}
        <ul className={c.levels}>
          <li><strong>Any account</strong><span>The full competition calendar, beginner resources and case summaries.</span></li>
          <li><strong>Members</strong><span>Full cases, decks, recordings, AI tools and writing case studies. Apply after you sign up, and an executive will review it.</span></li>
        </ul>
      </div>
      <AuthForm initial={mode === "signup" || mode === "forgot" ? mode : "signin"} next={to} linkError={!!error} />
    </div>
  );
}

import type { Metadata } from "next";
import { ExpiredReset, ResetForm } from "@/components/account/auth-form";

// The address holds a one-time token, so it must not be passed on to other sites.
export const metadata: Metadata = { title: "Choose a new password", referrer: "no-referrer", robots: { index: false, follow: false } };
export default async function ResetPassword({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { token, error } = await searchParams;
  return (
    <div className="wrap page planned">
      <h1>Choose a new password</h1>
      {typeof token === "string" && token && !error ? <ResetForm token={token} /> : <ExpiredReset />}
    </div>
  );
}

"use client";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { authClient } from "@/lib/auth-client";
import c from "./account.module.css";

type View = "signin" | "signup" | "forgot" | "verify" | "reset-sent";
type AuthError = { code?: string; status?: number; message?: string } | null;

function explain(e: NonNullable<AuthError>): string {
  if (e.status === 429) return "Too many attempts. Wait a minute, then try again.";
  switch (e.code) {
    case "INVALID_EMAIL_OR_PASSWORD": return "That email and password do not match. Check both, or reset your password.";
    case "USER_ALREADY_EXISTS": case "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL": return "You cannot create an account with this email. If it is yours, log in or reset your password.";
    case "INVALID_EMAIL": return "Enter a full email address, such as name@example.com.";
    case "PASSWORD_TOO_SHORT": return "Use at least 10 characters for your password.";
    case "PASSWORD_TOO_LONG": return "Use a password under 128 characters.";
    default: return "That did not work. Check your connection and try again.";
  }
}

export function PasswordField({ label, name = "password", isNew, hint }: { label: string; name?: string; isNew?: boolean; hint?: string }) {
  const [shown, setShown] = useState(false);
  return (
    <div className={`field ${c.password}`}>
      <label htmlFor={name}>{label}</label>
      {hint && <p className="hint" id={`${name}-hint`}>{hint}</p>}
      <input id={name} name={name} type={shown ? "text" : "password"} required minLength={isNew ? 10 : undefined} maxLength={128} autoComplete={isNew ? "new-password" : "current-password"} aria-describedby={hint && `${name}-hint`} />
      <button type="button" aria-label={shown ? "Hide password" : "Show password"} onClick={() => setShown(!shown)}>{shown ? "Hide" : "Show"}</button>
    </div>
  );
}

export function AuthForm({ initial, next, linkError }: { initial: "signin" | "signup" | "forgot"; next: string; linkError?: boolean }) {
  const [view, setView] = useState<View>(initial);
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const reduce = useReducedMotion();
  // After the link in the email, the login page passes signed-in people on to `next` and explains expired links.
  const callbackURL = `/login?next=${encodeURIComponent(next)}`;

  useEffect(() => {
    if (!wait) return;
    const t = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  function show(v: View) {
    setError("");
    setView(v);
    if (v === "signin" || v === "signup") {
      const p = new URLSearchParams();
      if (v === "signup") p.set("mode", "signup");
      if (next !== "/dashboard") p.set("next", next);
      window.history.replaceState(null, "", `/login${p.size ? `?${p}` : ""}`);
    }
    requestAnimationFrame(() => heading.current?.focus());
  }
  /** Runs one request with shared pending and error handling. */
  async function attempt(run: () => Promise<void>) {
    setBusy(true);
    setError("");
    try { await run(); } catch { setError("The site could not be reached. Check your connection and try again."); }
    setBusy(false);
  }
  // A full page load, so the header and every page pick up the new session.
  const enter = () => window.location.assign(next);

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const password = String(data.get("password") ?? "");
    const address = email.trim();
    void attempt(async () => {
      if (view === "signin") {
        const { error } = await authClient.signIn.email({ email: address, password });
        if (error?.code === "EMAIL_NOT_VERIFIED") return show("verify");
        if (error) return setError(explain(error));
        enter();
      } else if (view === "signup") {
        const name = String(data.get("name") ?? "").trim();
        if (!name) return setError("Enter your name.");
        const { data: result, error } = await authClient.signUp.email({ name, email: address, password, callbackURL });
        if (error) return setError(explain(error));
        if (result?.token) return enter();
        setWait(30);
        show("verify");
      } else if (view === "forgot") {
        const { error } = await authClient.requestPasswordReset({ email: address, redirectTo: "/reset-password" });
        // The answer is the same whether or not the address has an account.
        if (error?.status === 429) return setError(explain(error));
        show("reset-sent");
      }
    });
  }
  const resend = () => attempt(async () => {
    const { error } = await authClient.sendVerificationEmail({ email: email.trim(), callbackURL });
    if (error?.status === 429) return setError(explain(error));
    setWait(60);
  });

  if (view === "verify" || view === "reset-sent") {
    const verify = view === "verify";
    return (
      <div className={c.panel}>
        <h2 ref={heading} tabIndex={-1}>Check your email</h2>
        <p>{verify
          ? <>Confirm <strong>{email}</strong> to finish. Open the link we send there and you will be logged in.</>
          : <>If <strong>{email}</strong> has an account, a link to choose a new password is on its way. It works for one hour.</>}</p>
        <p className="hint">Nothing there? Look in your spam folder and check that the address is spelled correctly.</p>
        {verify && <button type="button" className="button outline" disabled={busy || wait > 0} onClick={resend}>{wait ? `Send again in ${wait} seconds` : busy ? "Sending…" : "Send the link again"}</button>}
        <p role="status" className={error ? "error" : "hint"}>{error}</p>
        <button type="button" className={c.linkButton} onClick={() => show("signin")}>Back to log in</button>
      </div>
    );
  }
  const signup = view === "signup";
  return (
    <div className={c.panel}>
      {view !== "forgot" && (
        <nav className={c.modes} aria-label="Account">
          {(["signin", "signup"] as const).map((m) => (
            <a key={m} href={`/login?${m === "signup" ? "mode=signup&" : ""}next=${encodeURIComponent(next)}`} aria-current={view === m ? "page" : undefined} onClick={(e) => { e.preventDefault(); show(m); }}>
              {m === "signin" ? "Log in" : "Sign up"}
              {view === m && <motion.span className={c.marker} layoutId="auth-mode" transition={{ duration: reduce ? 0 : 0.2 }} />}
            </a>
          ))}
        </nav>
      )}
      <h2 ref={heading} tabIndex={-1}>{view === "forgot" ? "Reset your password" : signup ? "Create your account" : "Welcome back"}</h2>
      {linkError && !error && <p className="notice bad" role="alert">That confirmation link has expired or was already used. Log in, and we can send you a new one.</p>}
      {view === "forgot" && <p>Enter your email and we will send you a link to choose a new password.</p>}
      <form className="form" onSubmit={submit}>
        {signup && <div className="field"><label htmlFor="name">Your name</label><input id="name" name="name" required maxLength={120} autoComplete="name" /></div>}
        <div className="field">
          <label htmlFor="email">Email</label>
          {signup && <p className="hint" id="email-hint">Any email works. It does not have to be a BUP address.</p>}
          <input id="email" name="email" type="email" required maxLength={254} autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-describedby={signup ? "email-hint" : undefined} />
        </div>
        {view !== "forgot" && <PasswordField key={view} label="Password" isNew={signup} hint={signup ? "At least 10 characters" : undefined} />}
        {error && <p className="notice bad" role="alert">{error}</p>}
        <button className={`button ${c.wide}`} disabled={busy}>{busy ? "One moment…" : view === "forgot" ? "Send the link" : signup ? "Create account" : "Log in"}</button>
      </form>
      {view === "signin" && <button type="button" className={c.linkButton} onClick={() => show("forgot")}>Forgot your password?</button>}
      {view === "forgot" && <button type="button" className={c.linkButton} onClick={() => show("signin")}>Back to log in</button>}
      {signup && <p className="hint">Read how we use your details in the <a href="/policies">privacy and content policy</a>.</p>}
    </div>
  );
}

export function ResetForm({ token }: { token: string }) {
  const [state, setState] = useState<"form" | "done" | "expired">("form");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const newPassword = String(data.get("password"));
    if (newPassword !== data.get("again")) return setError("The two passwords are not the same.");
    setBusy(true);
    setError("");
    try {
      const { error } = await authClient.resetPassword({ newPassword, token });
      if (!error) setState("done");
      else if (error.code === "INVALID_TOKEN") setState("expired");
      else setError(explain(error));
    } catch { setError("The site could not be reached. Check your connection and try again."); }
    setBusy(false);
  }
  if (state === "expired") return <ExpiredReset />;
  if (state === "done") return <div className={c.panel} role="status"><p>Your new password is saved.</p><p><a className="button" href="/login">Log in</a></p></div>;
  return (
    <form className="form" onSubmit={submit}>
      <PasswordField label="New password" isNew hint="At least 10 characters" />
      <PasswordField label="Repeat the new password" name="again" isNew />
      {error && <p className="notice bad" role="alert">{error}</p>}
      <div><button className="button" disabled={busy}>{busy ? "Saving…" : "Save password"}</button></div>
    </form>
  );
}
export const ExpiredReset = () => (
  <div className={c.panel} role="status">
    <p>This link has expired or was already used. Ask for a new one and use it within an hour.</p>
    <p><a className="button" href="/login?mode=forgot">Send a new link</a></p>
  </div>
);

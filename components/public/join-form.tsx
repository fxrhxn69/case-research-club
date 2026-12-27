"use client";
import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import { apply } from "@/app/join/actions";
import { Field } from "@/components/field";
import { Submit } from "@/components/submit";
import { emptyState } from "@/lib/form";
import { Outcome, useOutcomeFocus } from "./form-parts";

// The page swaps the form for the pending notice once an application is saved, so focus has to move across.
let justSent = false;
export function PendingHeading({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (justSent) ref.current?.focus(); justSent = false; }, []);
  return <h2 ref={ref} tabIndex={-1} style={{ outline: "none" }}>{children}</h2>;
}

export function JoinForm({ department, batch }: { department?: string | null; batch?: string | null }) {
  const [state, action] = useActionState(apply, emptyState);
  const root = useOutcomeFocus<HTMLDivElement>(state);
  return (
    <div ref={root}>
      <form action={action} className="form" onSubmit={() => { justSent = true; }}>
        <Outcome state={state} />
        <Field name="kind" label="I am applying as" state={state} required options={[{ value: "member", label: "A current student" }, { value: "alumni", label: "A former member (alumni)" }]} />
        <Field name="studentId" label="Student ID" hint="Executives use this to check that you studied at BUP. It is never shown publicly." state={state} required maxLength={40} autoComplete="off" />
        <Field name="department" label="Department" state={state} defaultValue={department ?? undefined} required maxLength={120} />
        <Field name="batch" label="Batch" state={state} defaultValue={batch ?? undefined} required maxLength={40} />
        <Field name="reason" label="Why do you want to join?" hint="A few sentences are enough. You do not need competition experience." state={state} required rows={5} maxLength={1500} />
        <p className="hint">Read how we <Link href="/policies#privacy">handle personal data</Link>.</p>
        <div><Submit pendingText="Sending…">Send application</Submit></div>
      </form>
    </div>
  );
}

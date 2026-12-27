"use client";
import { useActionState, useState } from "react";
import { Field } from "@/components/field";
import { Submit } from "@/components/submit";
import { contribute } from "@/lib/casebank/actions";
import { difficulties, difficultyLabel, kindLabel, kinds } from "@/lib/casebank/labels";
import { emptyState } from "@/lib/form";
import s from "./ui.module.css";

export function ContributeForm({ industries, types }: { industries: string[]; types: string[] }) {
  const [state, action] = useActionState(contribute, emptyState);
  const [entry, setEntry] = useState<"case" | "resource">("case");
  const hint = (v: string[], fallback: string) => `Reuse one if it fits: ${(v.length ? v.slice(0, 8) : [fallback]).join(", ")}.`;
  return (
    <form action={action} className="form">
      {state.message && <p className={`notice ${state.ok ? "" : "bad"}`} role={state.ok ? "status" : "alert"}>{state.message}</p>}
      <div role="group" aria-label="What are you adding?" className={s.switch} style={{ justifySelf: "start" }}>
        <button type="button" aria-pressed={entry === "case"} onClick={() => setEntry("case")}>A case</button>
        <button type="button" aria-pressed={entry === "resource"} onClick={() => setEntry("resource")}>A resource</button>
      </div>
      <input type="hidden" name="entry" value={entry} />
      <Field name="title" label="Title" state={state} required maxLength={160} />
      <Field name="summary" label="Summary" state={state} required rows={3} maxLength={400} hint="One or two sentences. Anyone with an account can read this, so leave out anything confidential." />
      {entry === "case" ? (
        <>
          <Field name="industry" label="Industry" state={state} required maxLength={60} hint={hint(industries, "Retail")} />
          <Field name="caseType" label="Case type" state={state} required maxLength={60} hint={hint(types, "Operations")} />
          <Field name="difficulty" label="Difficulty" state={state} required options={difficulties.map((d) => ({ value: d, label: difficultyLabel[d] }))} />
          <Field name="competitionName" label="Competition" state={state} maxLength={160} />
          <Field name="organiser" label="Organiser" state={state} maxLength={160} />
          <Field name="year" label="Year" state={state} maxLength={4} />
          <Field name="fileUrl" label="Link to the file" type="url" state={state} maxLength={500} />
        </>
      ) : (
        <>
          <Field name="kind" label="Type" state={state} required options={kinds.map((k) => ({ value: k, label: kindLabel[k] }))} />
          <Field name="topic" label="Topic" state={state} required maxLength={60} hint="For example Structure, Analysis, Operations or Marketing." />
          <Field name="level" label="Who is it for?" state={state} required options={[{ value: "beginner", label: "Beginners, open to anyone with an account" }, { value: "member", label: "Club members" }]} />
          <Field name="speaker" label="Speaker" state={state} maxLength={120} hint="For sessions." />
          <Field name="heldAt" label="Date held" type="date" state={state} hint="For sessions." />
          <Field name="url" label="Link to the file or recording" type="url" state={state} maxLength={500} />
        </>
      )}
      <Field name="body" label={entry === "case" ? "Case text" : "Notes or transcript"} state={state} rows={10} maxLength={60000} hint="Leave a blank line between paragraphs. Text here can be searched, so it helps more than a file alone." />
      <h2 className={s.h3} style={{ margin: "1rem 0 0" }}>Source and permission</h2>
      <Field name="source" label="Where does it come from?" state={state} required rows={2} maxLength={500} hint="Name the author, competition or website." />
      <Field name="sourceUrl" label="Link to the original" type="url" state={state} maxLength={500} />
      <Field name="basis" label="May the club share it?" state={state} required options={[
        { value: "unsure", label: "I am not sure" }, { value: "own", label: "Yes, I made it" }, { value: "organiser", label: "Yes, the owner gave permission" }, { value: "public", label: "It is published openly" },
      ]} />
      <Field name="permissionDetails" label="Permission details" state={state} rows={2} maxLength={1000} hint="Who agreed, when, and any conditions." />
      <p className="hint">An executive checks every contribution. Until permission is confirmed, only the summary and a link to the original are shown.</p>
      <div><Submit pendingText="Sending…">Send for review</Submit></div>
    </form>
  );
}

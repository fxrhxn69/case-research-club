"use client";
import { useActionState, useEffect, useRef } from "react";
import { Field } from "@/components/field";
import { Submit } from "@/components/submit";
import { emptyState } from "@/lib/form";
import c from "./account.module.css";
import { saveProfile } from "./actions";

export type Profile = { name: string; department: string; batch: string; bio: string; skills: string; linkedin: string; directoryVisible: boolean };
export function ProfileForm({ profile, listed }: { profile: Profile; listed: boolean }) {
  const [state, action] = useActionState(saveProfile, emptyState);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state.errors) form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus(); }, [state]);
  const visible = state.values ? state.values.directoryVisible === "on" : profile.directoryVisible;
  return (
    <form ref={form} action={action} className="form">
      <Field name="name" label="Name" required maxLength={120} autoComplete="name" state={state} defaultValue={profile.name} />
      <Field name="department" label="Department" maxLength={120} state={state} defaultValue={profile.department} />
      <Field name="batch" label="Batch" maxLength={40} state={state} defaultValue={profile.batch} />
      <Field name="bio" label="About you" rows={5} maxLength={1000} state={state} defaultValue={profile.bio} hint="Your interests and competition experience, in a few sentences" />
      <Field name="skills" label="Skills" maxLength={1000} state={state} defaultValue={profile.skills} hint="Separate with commas, up to 12. For example: market research, Excel, presenting" />
      <Field name="linkedin" label="LinkedIn" type="url" maxLength={1000} state={state} defaultValue={profile.linkedin} hint="Starts with https://" />
      <div className={c.switch}>
        <input type="checkbox" id="directoryVisible" name="directoryVisible" key={String(visible)} defaultChecked={visible} aria-describedby="directory-hint" />
        <label htmlFor="directoryVisible">Show me in the member directory</label>
        <div id="directory-hint">
          Off unless you turn it on. When it is on, anyone can see your name, department, batch, bio, skills and LinkedIn. Your email, student ID and activity stay private.
          {!listed && " Only approved members and alumni are listed, so this takes effect once your membership is approved."}
        </div>
      </div>
      <div className="actions">
        <Submit>Save profile</Submit>
        <span role="status" className={state.ok ? "" : "error"}>{state.message}</span>
      </div>
    </form>
  );
}

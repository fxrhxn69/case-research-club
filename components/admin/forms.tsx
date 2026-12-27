"use client";
import { startTransition, useActionState, useEffect, useId, useRef, useState } from "react";
import { Field } from "@/components/field";
import { Submit } from "@/components/submit";
import { emptyState, type FormState } from "@/lib/form";
import c from "./admin.module.css";

export type Action = (state: FormState, data: FormData) => Promise<FormState>;
type Hidden = Record<string, string>;
type Option = { value: string; label: string };

const HiddenFields = ({ values = {} }: { values?: Hidden }) => Object.entries(values).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />);
/** Always in the page, so screen readers announce what changes inside it. */
const Message = ({ state }: { state: FormState }) => (
  <span role="status" className={`${c.message} ${state.ok ? "" : c.bad}`}>{state.message || Object.values(state.errors ?? {})[0]}</span>
);

// ---- Full edit forms, described as data ----
export type FieldSpec = { half?: boolean; name: string; label: string; hint?: string } & (
  | { kind?: "field"; value?: string; type?: string; required?: boolean; rows?: number; options?: Option[]; maxLength?: number }
  | { kind: "check"; value: boolean }
  | { kind: "rows"; value: Record<string, string>[]; columns: { key: string; label: string }[]; add: string }
);
/** `when`: show the text only while that field has one of these values. */
export type Group = { title: string; text?: string; fields: FieldSpec[]; note?: { text: string; when: Record<string, string[]> } };

export function EditForm({ action, id, groups, submit = "Save changes" }: { action: Action; id?: string; groups: Group[]; submit?: string }) {
  const [state, run] = useActionState(action, emptyState);
  const [live, setLive] = useState<Hidden>(() => Object.fromEntries(groups.flatMap((g) => g.fields).filter((f) => typeof f.value === "string").map((f) => [f.name, f.value as string])));
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.errors) form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
  }, [state]);
  return (
    <form ref={form} action={run} className={c.form} onChange={(e) => {
      const t = e.target as unknown as HTMLInputElement;
      if (t instanceof HTMLSelectElement) setLive((v) => ({ ...v, [t.name]: t.value }));
    }}>
      <HiddenFields values={{ id: id ?? "" }} />
      {groups.map((g) => (
        <section key={g.title} className={c.group}>
          <div>
            <h2>{g.title}</h2>
            {g.text && <p className={c.quiet}>{g.text}</p>}
          </div>
          {g.fields.map((f) => {
            if (f.kind === "check") return <Check key={f.name} spec={f} state={state} />;
            if (f.kind === "rows") return <Rows key={f.name} spec={f} error={state.errors?.[f.name]} />;
            const { half, kind: _, value, ...rest } = f;
            return <div key={f.name} className={half ? c.half : undefined}><Field {...rest} state={state} defaultValue={value} /></div>;
          })}
          {g.note && <div role="status">{Object.entries(g.note.when).every(([k, v]) => v.includes(live[k])) && <p className="notice">{g.note.text}</p>}</div>}
        </section>
      ))}
      <div className={c.save}>
        <Submit>{submit}</Submit>
        <Message state={state} />
      </div>
    </form>
  );
}
function Check({ spec, state }: { spec: Extract<FieldSpec, { kind: "check" }>; state: FormState }) {
  const on = state.values ? state.values[spec.name] === "on" : spec.value;
  return (
    <label className={c.check}>
      <input type="checkbox" name={spec.name} defaultChecked={on} key={String(on)} />
      {spec.label}
      {spec.hint && <span className={c.hintText}>{spec.hint}</span>}
    </label>
  );
}
function Rows({ spec, error }: { spec: Extract<FieldSpec, { kind: "rows" }>; error?: string }) {
  const [list, setList] = useState(() => spec.value.map((values, key) => ({ key, values })));
  const next = useRef(spec.value.length);
  const box = useRef<HTMLFieldSetElement>(null);
  const uid = useId();
  const add = () => {
    setList((l) => [...l, { key: next.current++, values: Object.fromEntries(spec.columns.map((x) => [x.key, ""])) }]);
    requestAnimationFrame(() => [...(box.current?.querySelectorAll<HTMLElement>("[data-first]") ?? [])].at(-1)?.focus());
  };
  return (
    <fieldset ref={box} className={c.rows} aria-describedby={error ? uid : undefined}>
      <legend>{spec.label}</legend>
      {spec.hint && <p className="hint">{spec.hint}</p>}
      <input type="hidden" name={spec.name} value={JSON.stringify(list.map((r) => r.values))} />
      {list.map((r, i) => (
        <div key={r.key}>
          {spec.columns.map((col, n) => (
            <input key={col.key} className={c.input} data-first={n === 0 ? "" : undefined} aria-label={`${col.label}, row ${i + 1}`} placeholder={col.label}
              value={r.values[col.key] ?? ""} aria-invalid={error && !r.values[col.key] ? true : undefined}
              onChange={(e) => { const v = e.target.value; setList((l) => l.map((x) => (x.key === r.key ? { ...x, values: { ...x.values, [col.key]: v } } : x))); }} />
          ))}
          <button type="button" className={c.small} aria-label={`Remove row ${i + 1}`} onClick={() => setList((l) => l.filter((x) => x.key !== r.key))}>Remove</button>
        </div>
      ))}
      <div><button type="button" className={c.small} onClick={add}>{spec.add}</button></div>
      {error && <p id={uid} className="error">{error}</p>}
    </fieldset>
  );
}

// ---- Small forms used inside rows ----
/** One select, an optional text box, and Save. Save becomes available when something has changed. */
export function InlineForm({ action, hidden, select, input }: {
  action: Action; hidden: Hidden; select: { name: string; label: string; value: string; options: Option[] }; input?: { name: string; label: string; value: string };
}) {
  const [state, run, pending] = useActionState(action, emptyState);
  const [value, setValue] = useState(select.value);
  const [text, setText] = useState(input?.value ?? "");
  const changed = value !== select.value || (!!input && text !== input.value);
  return (
    <form action={run} className={c.inline} onSubmit={(e) => {
      // Submitted by hand because React resets a form after its action, which would show the old choice again.
      e.preventDefault();
      const data = new FormData(e.currentTarget);
      startTransition(() => run(data));
    }}>
      <HiddenFields values={hidden} />
      <select className={c.input} name={select.name} aria-label={select.label} value={value} onChange={(e) => setValue(e.target.value)}>
        {select.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      {input && <input className={c.input} name={input.name} aria-label={input.label} placeholder={input.label} value={text} maxLength={120} onChange={(e) => setText(e.target.value)} />}
      <button className={c.small} disabled={!changed || pending}>{pending ? "Saving…" : "Save"}</button>
      <Message state={state} />
    </form>
  );
}
export function ButtonForm({ action, hidden, children, label, disabled }: { action: Action; hidden: Hidden; children: React.ReactNode; label?: string; disabled?: boolean }) {
  const [state, run, pending] = useActionState(action, emptyState);
  return (
    <form action={run} className={c.inline}>
      <HiddenFields values={hidden} />
      <button className={c.small} aria-label={label} disabled={disabled || pending}>{children}</button>
      <Message state={state} />
    </form>
  );
}
/** A note plus the decisions that go with it. */
export function ReviewForm({ action, hidden, noteLabel, hint, choices }: {
  action: Action; hidden: Hidden; noteLabel: string; hint?: string; choices: { value: string; label: string; solid?: boolean }[];
}) {
  const [state, run, pending] = useActionState(action, emptyState);
  const uid = useId();
  const error = state.errors?.note;
  return (
    <form action={run} className={c.review}>
      <HiddenFields values={hidden} />
      <label htmlFor={uid}>{noteLabel}</label>
      {hint && <p id={`${uid}-h`} className="hint">{hint}</p>}
      <textarea id={uid} name="note" rows={3} maxLength={2000} className={c.input} defaultValue={state.values?.note}
        aria-invalid={error ? true : undefined} aria-describedby={[hint && `${uid}-h`, error && `${uid}-e`].filter(Boolean).join(" ") || undefined} />
      {error && <p id={`${uid}-e`} className="error">{error}</p>}
      <div className={c.row}>
        {choices.map((x) => <button key={x.value} name="decision" value={x.value} disabled={pending} className={`${c.small} ${x.solid ? c.solid : ""}`}>{x.label}</button>)}
      </div>
      {!error && <Message state={state} />}
    </form>
  );
}
/** Opens a modal dialog before running a destructive action. The browser traps focus, and Escape cancels. */
export function ConfirmForm({ action, hidden, trigger, title, text, confirm }: { action: Action; hidden: Hidden; trigger: string; title: string; text: string; confirm: string }) {
  const [state, run, pending] = useActionState(action, emptyState);
  const dialog = useRef<HTMLDialogElement>(null);
  const uid = useId();
  useEffect(() => { if (state.ok) dialog.current?.close(); }, [state]);
  return (
    <>
      <button type="button" className={c.small} onClick={() => dialog.current?.showModal()}>{trigger}</button>
      <dialog ref={dialog} className={c.dialog} aria-labelledby={`${uid}-t`} aria-describedby={`${uid}-d`}>
        <h2 id={`${uid}-t`}>{title}</h2>
        <p id={`${uid}-d`}>{text}</p>
        <form action={run} className={c.row}>
          <HiddenFields values={hidden} />
          <button type="button" className={c.small} autoFocus onClick={() => dialog.current?.close()}>Cancel</button>
          <button className={`${c.small} ${c.danger}`} disabled={pending}>{pending ? "Working…" : confirm}</button>
          {!state.ok && <Message state={state} />}
        </form>
      </dialog>
    </>
  );
}

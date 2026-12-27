"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { studyLimits as L, studyTopics } from "@/lib/casebank/labels";
import { deleteStudy, saveStudy, submitStudy, type StudyDraft } from "@/lib/casebank/study-actions";
import { StudyArticle } from "./study-article";
import s from "./ui.module.css";

export function StudyEditor({ id, initial, authorName, again }: { id: string; initial: StudyDraft; authorName: string; again: boolean }) {
  const [d, setD] = useState(initial);
  const [keys, setKeys] = useState(() => initial.sections.map((_, i) => i));
  const nextKey = useRef(initial.sections.length);
  const [preview, setPreview] = useState(false);
  const [status, setStatus] = useState("All changes saved");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const router = useRouter();
  const latest = useRef(d);
  const dirty = useRef(false);
  const saving = useRef<Promise<void> | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const stopped = useRef(false);

  /** One save at a time, always ending with the newest text. */
  const save = useCallback((): Promise<void> => {
    clearTimeout(timer.current);
    if (saving.current) return saving.current;
    const run = async () => {
      while (dirty.current && !stopped.current) {
        dirty.current = false;
        setStatus("Saving…");
        const r = await saveStudy(id, latest.current).catch(() => null);
        if (!r?.ok) {
          dirty.current = true;
          setStatus(r?.message ?? "Not saved. Check your connection. Trying again soon.");
          if (r) setErrors(r.errors ?? {}); else timer.current = setTimeout(() => void save(), 8000);
          return;
        }
        setStatus(`Saved at ${new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`);
      }
    };
    return (saving.current = run().finally(() => { saving.current = null; }));
  }, [id]);
  const change = (next: StudyDraft) => {
    setD(next);
    latest.current = next;
    dirty.current = true;
    setStatus("Not saved yet");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void save(), 1200);
  };
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (dirty.current) e.preventDefault(); };
    addEventListener("beforeunload", warn);
    return () => { removeEventListener("beforeunload", warn); if (dirty.current) void save(); };
  }, [save]);

  const field = (path: string, label: string, value: string, set: (v: string) => void, max: number, o: { rows?: number; hint?: string } = {}) => {
    const key = `f-${path.replaceAll(".", "-")}`;
    const p = {
      id: key, value, maxLength: max, "aria-invalid": errors[path] ? (true as const) : undefined, onBlur: () => { if (dirty.current) void save(); },
      "aria-describedby": [o.hint && `${key}-hint`, errors[path] && `${key}-error`].filter(Boolean).join(" ") || undefined,
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => { set(e.target.value); if (errors[path]) setErrors(({ [path]: _, ...rest }) => rest); },
    };
    return (
      <div className="field">
        <label htmlFor={key}>{label}</label>
        {o.hint && <p className="hint" id={`${key}-hint`}>{o.hint}</p>}
        {o.rows ? <textarea rows={o.rows} {...p} /> : <input {...p} />}
        {value.length > max * 0.8 && <p className={s.count}>{value.length} of {max} characters</p>}
        {errors[path] && <p className="error" id={`${key}-error`}>{errors[path]}</p>}
      </div>
    );
  };
  const section = (i: number, v: Partial<StudyDraft["sections"][number]>) => change({ ...d, sections: d.sections.map((x, j) => (j === i ? { ...x, ...v } : x)) });
  const move = (i: number, to: number) => {
    const swap = <T,>(v: T[]) => { const c = [...v]; [c[i], c[to]] = [c[to], c[i]]; return c; };
    setKeys(swap); setErrors({});
    change({ ...d, sections: swap(d.sections) });
  };

  async function submit() {
    setBusy(true); setMessage("");
    if (dirty.current || saving.current) await save();
    const r = await submitStudy(id, latest.current).catch(() => ({ ok: false, message: "Not submitted. Check your connection and try again.", errors: undefined }));
    if (r.ok) { stopped.current = true; dirty.current = false; clearTimeout(timer.current); router.refresh(); return; }
    setBusy(false); setMessage(r.message); setErrors(r.errors ?? {}); setPreview(false);
    const first = Object.keys(r.errors ?? {})[0];
    if (first) requestAnimationFrame(() => document.getElementById(`f-${first.replaceAll(".", "-")}`)?.focus());
  }

  return (
    <>
      <div className={s.bar}>
        <div className={s.switch} role="group" aria-label="View">
          <button type="button" aria-pressed={!preview} onClick={() => setPreview(false)}>Write</button>
          <button type="button" aria-pressed={preview} onClick={() => setPreview(true)}>Preview</button>
        </div>
        <span className="hint" role="status">{status}</span>
      </div>
      {preview ? <div className="article"><StudyArticle study={{ ...d, authorName }} preview /></div> : (
        <div className={s.editor}>
          {field("title", "Title", d.title, (title) => change({ ...d, title }), L.title)}
          <div className="field">
            <label htmlFor="f-topic">Topic</label>
            <select id="f-topic" value={d.topic} aria-invalid={errors.topic ? true : undefined} aria-describedby={errors.topic ? "f-topic-error" : undefined} onChange={(e) => change({ ...d, topic: e.target.value })}>
              <option value="">Choose a topic</option>{studyTopics.map((t) => <option key={t}>{t}</option>)}
            </select>
            {errors.topic && <p className="error" id="f-topic-error">{errors.topic}</p>}
          </div>
          {field("summary", "Summary", d.summary, (summary) => change({ ...d, summary }), L.summary, { rows: 3, hint: "What is the situation, and why is it interesting? This appears in the list." })}
          {field("insight", "The insight", d.insight, (insight) => change({ ...d, insight }), L.insight, { rows: 2, hint: "The one sentence you want readers to remember." })}
          {d.sections.map((x, i) => (
            <fieldset key={keys[i]} className={s.block} style={{ border: 0, borderTop: "2px solid #000", margin: 0, paddingInline: 0 }}>
              <legend className={s.vh}>Section {i + 1}</legend>
              {field(`sections.${i}.heading`, `Section ${i + 1} heading`, x.heading, (heading) => section(i, { heading }), L.heading)}
              {field(`sections.${i}.body`, "Text", x.body, (body) => section(i, { body }), L.body, { rows: 9, hint: "Leave a blank line between paragraphs. Name your sources." })}
              <div className={s.tools}>
                {i > 0 && <button type="button" className={s.linkbutton} onClick={() => move(i, i - 1)}>Move up</button>}
                {i < d.sections.length - 1 && <button type="button" className={s.linkbutton} onClick={() => move(i, i + 1)}>Move down</button>}
                {d.sections.length > 1 && <button type="button" className={s.linkbutton} onClick={() => { if (x.body && !window.confirm("Remove this section and its text?")) return; setKeys(keys.filter((_, j) => j !== i)); setErrors({}); change({ ...d, sections: d.sections.filter((_, j) => j !== i) }); }}>Remove section {i + 1}</button>}
              </div>
            </fieldset>
          ))}
          {errors.sections && <p className="error">{errors.sections}</p>}
          {d.sections.length < L.sections && <div><button type="button" className="button outline" onClick={() => { setKeys([...keys, nextKey.current++]); change({ ...d, sections: [...d.sections, { heading: "", body: "" }] }); }}>Add a section</button></div>}
        </div>
      )}
      <div className={s.block} style={{ marginTop: "2.5rem", maxWidth: 800 }}>
        <p>You cannot edit the study while an executive reviews it. It will be published under the name {authorName}.</p>
        {message && <p className="notice bad" role="alert">{message}</p>}
        <div className={s.actions} style={{ marginTop: 0 }}>
          <button type="button" className="button" disabled={busy} onClick={() => void submit()}>{busy ? "Submitting…" : again ? "Submit again" : "Submit for review"}</button>
          {confirm ? <>
            <button type="button" className={s.linkbutton} onClick={async () => { stopped.current = true; dirty.current = false; clearTimeout(timer.current); const r = await deleteStudy(id); if (r && !r.ok) setMessage(r.message); }}>Yes, delete it for good</button>
            <button type="button" className={s.linkbutton} onClick={() => setConfirm(false)}>Keep it</button>
          </> : <button type="button" className={s.linkbutton} onClick={() => setConfirm(true)}>Delete this draft</button>}
        </div>
      </div>
    </>
  );
}

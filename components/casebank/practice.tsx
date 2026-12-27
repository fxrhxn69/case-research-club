"use client";
import { MotionConfig, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { Feedback } from "@/db/schema";
import type { FeedbackStatus } from "@/lib/ai/feedback";
import a from "./ai.module.css";
import { noteFor } from "./practice-notes";
import ui from "./ui.module.css";

export function PracticeForm({ slug, userId, min, max, deckMax, enabled, left }: { slug: string; userId: string; min: number; max: number; deckMax: number; enabled: boolean; left: number }) {
  const key = `crc-practice-${userId}-${slug}`;
  const [answer, setAnswer] = useState("");
  const [saved, setSaved] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [deckError, setDeckError] = useState("");
  const router = useRouter();
  useEffect(() => {
    try { const d = localStorage.getItem(key); if (d) { setAnswer(d); setSaved("Draft restored from this device."); } } catch { /* storage blocked */ }
  }, [key]);
  const write = (v: string) => {
    setAnswer(v);
    try { if (v) localStorage.setItem(key, v); else localStorage.removeItem(key); setSaved("Draft saved on this device."); } catch { setSaved("Drafts cannot be saved in this browser. Keep a copy."); }
  };
  const words = answer.trim() ? answer.trim().split(/\s+/).length : 0;

  return (
    <form className={ui.stack} onSubmit={async (e) => {
      e.preventDefault();
      const form = new FormData(e.currentTarget);
      form.set("case", slug);
      const deck = form.get("deck");
      if (deck instanceof File && !deck.size) form.delete("deck");
      if (answer.trim().length < min) return setError(`Write at least ${min} characters.`);
      if (deckError) return;
      setBusy(true); setError("");
      try {
        const res = await fetch("/api/ai/practice", { method: "POST", body: form });
        const data = await res.json() as { id?: string; status?: FeedbackStatus; message?: string };
        if (!data.id) throw new Error(data.message);
        try { localStorage.removeItem(key); } catch { /* storage blocked */ }
        router.push(`/casebank/practice/${data.id}${data.status === "ok" ? "" : `?note=${data.status}`}`);
      } catch (err) {
        setBusy(false);
        setError(err instanceof Error && err.message && !(err instanceof TypeError || err instanceof SyntaxError) ? err.message : "The answer was not sent. Your draft is still here. Check your connection, then look under your attempts before sending again.");
      }
    }}>
      <Timer />
      <div className="field">
        <label htmlFor="answer">Your answer</label>
        <p className="hint" id="answer-hint">Open with your recommendation. Then give the evidence, the risks and the next step.</p>
        <textarea id="answer" name="answer" rows={16} required maxLength={max} value={answer} onChange={(e) => write(e.target.value)} readOnly={busy} aria-describedby="answer-hint answer-count" />
        <p className="hint" id="answer-count">{words} {words === 1 ? "word" : "words"}. <span role="status">{saved}</span></p>
      </div>
      <div className="field">
        <label htmlFor="deck">Your deck <span>(optional)</span></label>
        <p className="hint" id="deck-hint">PDF, up to 4 MB. It is used for this feedback only and the club does not keep it.</p>
        <input id="deck" name="deck" type="file" accept="application/pdf" disabled={busy || !enabled} aria-describedby="deck-hint" aria-invalid={deckError ? true : undefined}
          onChange={(e) => { const f = e.target.files?.[0]; setDeckError(!f ? "" : f.type !== "application/pdf" ? "Choose a PDF file." : f.size > deckMax ? "This file is over 4 MB. Export a smaller PDF." : ""); }} />
        {deckError && <p className="error" role="alert">{deckError}</p>}
      </div>
      {error && <p className="notice bad" role="alert">{error}</p>}
      <div className={a.bar}>
        <button className="button" disabled={busy}>{busy ? "Working…" : enabled && left > 0 ? "Get feedback" : "Save attempt"}</button>
        {enabled && <span className="hint">{left} left this month</span>}
      </div>
      <div role="status">{busy && <><p className="hint">{enabled && left > 0 ? "Reading your answer. This can take up to a minute, so keep this page open." : "Saving your answer."}</p><span className={a.thinking} aria-hidden="true" /></>}</div>
    </form>
  );
}

function Timer() {
  const [minutes, setMinutes] = useState(30);
  const [left, setLeft] = useState<number | null>(null); // seconds; null: not started
  const [running, setRunning] = useState(false);
  const end = useRef(0);
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => {
      const s = Math.max(0, Math.round((end.current - Date.now()) / 1000));
      setLeft(s);
      if (!s) setRunning(false);
    }, 250);
    return () => clearInterval(t);
  }, [running]);
  const start = () => { const s = left || minutes * 60; end.current = Date.now() + s * 1000; setLeft(s); setRunning(true); };
  const shown = left ?? minutes * 60;
  return (
    <div className={a.timer} role="group" aria-label="Optional timer">
      <span className={`${a.clock} ${left !== null && left <= 60 ? a.low : ""}`} role="timer">{Math.floor(shown / 60)}:{String(shown % 60).padStart(2, "0")}</span>
      {left === null && <select aria-label="Timer length" value={minutes} onChange={(e) => setMinutes(+e.target.value)}>{[15, 30, 45, 60, 90].map((m) => <option key={m} value={m}>{m} minutes</option>)}</select>}
      {left !== 0 && <button type="button" className={ui.save} onClick={() => (running ? setRunning(false) : start())}>{running ? "Pause" : left === null ? "Start timer" : "Resume"}</button>}
      {left !== null && !running && <button type="button" className={ui.linkbutton} onClick={() => setLeft(null)}>Reset</button>}
      <span role="status" className="hint">{left === 0 ? "Time is up. You can still finish and send." : ""}</span>
    </div>
  );
}

/** Asks again for an attempt that was saved without feedback. */
export function Retry({ id }: { id: string }) {
  const [state, setState] = useState<"" | "busy">("");
  const [message, setMessage] = useState("");
  const router = useRouter();
  return (
    <div className={ui.stack}>
      <div><button type="button" className="button" disabled={!!state} onClick={async () => {
        setState("busy"); setMessage("");
        try {
          const data = await (await fetch(`/api/ai/practice/${id}`, { method: "POST" })).json() as { status?: FeedbackStatus; message?: string };
          if (data.status === "ok") router.replace(`/casebank/practice/${id}`), router.refresh();
          else setMessage(data.message ?? noteFor(data.status) ?? "Please try again.");
        } catch { setMessage("The connection was lost. Reload the page to check whether feedback arrived."); }
        setState("");
      }}>{state ? "Working…" : "Get feedback"}</button></div>
      <div role="status">{state && <><p className="hint">Reading your answer. This can take up to a minute.</p><span className={a.thinking} aria-hidden="true" /></>}{message && <p className="notice bad">{message}</p>}</div>
    </div>
  );
}

/** Bars grow into place. The numbers and comments are plain text, so nothing depends on seeing the animation. */
export function Scores({ scores }: { scores: Feedback["scores"] }) {
  const low = Math.min(...scores.map((x) => x.score));
  const focus = scores.findIndex((x) => x.score === low);
  return (
    <MotionConfig reducedMotion="user">
      <div className={a.scores}>
        {scores.map((x, i) => (
          <div key={x.area} className={a.score}>
            <div><h3>{x.area}</h3><p className={a.num} style={{ margin: 0 }}><b>{x.score}</b> out of 10</p></div>
            <div>
              <div className={a.track} aria-hidden="true">
                <motion.div className={`${a.fill} ${i === focus ? a.focus : ""}`} initial={{ width: 0 }} whileInView={{ width: `${x.score * 10}%` }} viewport={{ once: true }} transition={{ duration: 0.8, delay: i * 0.1, ease: [0.2, 0.7, 0.2, 1] }} />
              </div>
              <p>{x.comment}{i === focus && <> <strong>Work on this area first.</strong></>}</p>
            </div>
          </div>
        ))}
      </div>
    </MotionConfig>
  );
}

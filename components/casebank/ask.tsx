"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { AskEvent, AskSource } from "@/lib/ai/events";
import { flagAnswer } from "@/lib/casebank/actions";
import a from "./ai.module.css";
import { AnswerText, SourceList, sourceHref } from "./answer";
import ui from "./ui.module.css";

type Result = { question: string; text: string; sources: AskSource[]; state: "waiting" | "writing" | "done"; id?: string; cut?: boolean; error?: string; matches?: Extract<AskEvent, { t: "matches" }> };
const starters = ["How do I find the bottleneck in a process?", "How do I estimate the size of a market?", "How should I break down falling profit?"];
const why = {
  none: "The club has nothing on this yet. Try other words, or contribute something that covers it.",
  off: "The AI is not switched on yet. This is the club material that matches your question.",
  limit: "You have used all your questions for this month. This is the club material that matches.",
};

export function Ask({ enabled, left, max }: { enabled: boolean; left: number; max: number }) {
  const [q, setQ] = useState("");
  const [r, setR] = useState<Result | null>(null);
  const router = useRouter();
  const abort = useRef<AbortController>(undefined);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => () => abort.current?.abort(), []);
  const busy = !!r && r.state !== "done";

  async function ask(question: string) {
    if (question.trim().length < 5 || busy) return;
    abort.current = new AbortController();
    setR({ question, text: "", sources: [], state: "waiting" });
    requestAnimationFrame(() => heading.current?.focus());
    const on = (e: AskEvent) => setR((x) => {
      if (!x) return x;
      switch (e.t) {
        case "text": return e.v ? { ...x, text: x.text + e.v, state: "writing" } : x;
        case "source": return { ...x, sources: [...x.sources, e.v] };
        case "done": return { ...x, state: "done", id: e.id, cut: e.cut };
        case "matches": return { ...x, state: "done", matches: e };
        case "error": return { ...x, state: "done", error: e.message };
      }
    });
    try {
      const res = await fetch("/api/ai/ask", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question }), signal: abort.current.signal });
      if (!res.body) throw new Error();
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let rest = "", ended = false;
      for (;;) {
        const { value, done } = await reader.read();
        const lines = (rest + (value ?? "")).split("\n");
        rest = lines.pop() ?? "";
        for (const l of lines) if (l) { const e = JSON.parse(l) as AskEvent; if (e.t === "done" || e.t === "matches" || e.t === "error") ended = true; on(e); }
        if (done) break;
      }
      if (!ended) throw new Error();
      setQ("");
    } catch {
      if (abort.current?.signal.aborted) on({ t: "error", message: "Stopped. This question counts towards your limit." });
      else on({ t: "error", message: "The connection was lost. Check your internet and try again." });
    }
    router.refresh(); // allowance and history
  }

  return (
    <>
      <form className={a.ask} onSubmit={(e) => { e.preventDefault(); void ask(q); }}>
        <div className="field">
          <label htmlFor="question">Your question</label>
          <textarea id="question" rows={3} minLength={5} maxLength={max} required value={q} onChange={(e) => setQ(e.target.value)} aria-describedby="ask-note"
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); } }} />
        </div>
        <div className={a.bar}>
          {busy ? <button key="stop" type="button" className="button outline" onClick={() => abort.current?.abort()}>Stop</button>
            : <button key="ask" type="submit" className="button">{enabled && left > 0 ? "Ask" : "Find material"}</button>}
          {enabled && <span className="hint">{left} {left === 1 ? "question" : "questions"} left this month</span>}
        </div>
        {!r && <div className={a.starters} role="group" aria-label="Example questions">{starters.map((x) => <button key={x} type="button" onClick={() => { setQ(x); void ask(x); }}>{x}</button>)}</div>}
      </form>

      {r && (
        <section className={a.answer} aria-busy={busy}>
          <h2 ref={heading} tabIndex={-1} className={a.question}>{r.question}</h2>
          <span className={ui.vh} role="status">{busy ? "Writing an answer" : r.error ? "" : "Answer ready"}</span>
          {r.state === "waiting" && <div><p className="hint">Reading club material. This can take up to a minute when Google is busy.</p><span className={a.thinking} aria-hidden="true" /></div>}
          {r.matches && (
            <>
              <p className="notice">{why[r.matches.reason]}</p>
              {r.matches.items.length > 0 ? <ul className={ui.links}>{r.matches.items.map((m) => <li key={m.kind + m.slug}><Link href={sourceHref(m)}><strong>{m.title}</strong><span>{m.summary}</span></Link></li>)}</ul>
                : <Link className="text-link" href="/casebank/contribute">Contribute material</Link>}
            </>
          )}
          {r.text && <AnswerText text={r.text} sources={r.sources} id="now" />}
          {r.cut && <p className="notice">The answer reached its length limit. Ask about one part of it for more.</p>}
          {r.error && <p className="notice bad" role="alert">{r.error}</p>}
          <SourceList sources={r.sources} id="now" />
          {r.id && <><p className="hint">Written by AI from club material. Open the sources before you rely on it.</p><Flag id={r.id} /></>}
        </section>
      )}
    </>
  );
}

export function Flag({ id, initial = false }: { id: string; initial?: boolean }) {
  const [on, setOn] = useState(initial);
  const [state, setState] = useState<"" | "busy" | "failed">("");
  return (
    <div>
      <button type="button" className={ui.linkbutton} disabled={state === "busy"} onClick={async () => {
        setState("busy");
        const res = await flagAnswer(id, !on).catch(() => ({ ok: false }));
        if (res.ok) setOn(!on);
        setState(res.ok ? "" : "failed");
      }}>{on ? "Undo report" : "Report a problem with this answer"}</button>
      <p role="status" className="hint">{state === "failed" ? "That did not save. Try again." : on ? "Reported. An executive can now review this question and answer." : ""}</p>
    </div>
  );
}

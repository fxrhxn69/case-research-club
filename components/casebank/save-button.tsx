"use client";
import { startTransition, useOptimistic, useState } from "react";
import { setSaved } from "@/lib/casebank/actions";
import s from "./ui.module.css";

export function SaveButton({ kind, id, title, saved }: { kind: "competition" | "case" | "resource"; id: string; title: string; saved: boolean }) {
  const [on, setOn] = useOptimistic(saved);
  const [failed, setFailed] = useState(false);
  return (
    <>
      <button type="button" className={`${s.save} ${on ? s.on : ""}`} aria-label={on ? `Saved: ${title}. Select to remove` : `Save ${title}`}
        onClick={() => startTransition(async () => {
          setOn(!on);
          setFailed(false);
          const r = await setSaved(kind, id, !on).catch(() => ({ ok: false }));
          if (!r.ok) startTransition(() => setFailed(true));
        })}>{on ? "Saved" : "Save"}</button>
      <span role="status" className={failed ? "error" : s.vh}>{failed ? "Not saved. Try again." : ""}</span>
    </>
  );
}

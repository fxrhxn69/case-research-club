"use client";
import { useEffect, useRef } from "react";
import type { FormState } from "@/lib/form";
import { trapName } from "./trap";
import css from "./public.module.css";

export function Trap() {
  return (
    <div className={css.trap} aria-hidden="true">
      <label>Leave this empty<input name={trapName} tabIndex={-1} autoComplete="off" /></label>
    </div>
  );
}

/** Moves focus to the confirmation, the first wrong field, or the message after a form comes back. */
export function useOutcomeFocus<T extends HTMLElement>(state: FormState) {
  const ref = useRef<T>(null);
  useEffect(() => {
    if (!state.message) return;
    const el = ref.current;
    (el?.querySelector<HTMLElement>("[aria-invalid]") ?? el?.querySelector<HTMLElement>("[data-outcome]") ?? el)?.focus();
  }, [state]);
  return ref;
}

export function Outcome({ state }: { state: FormState }) {
  return state.message && !state.ok ? <p className="notice bad" role="alert" tabIndex={-1} data-outcome>{state.message}</p> : null;
}

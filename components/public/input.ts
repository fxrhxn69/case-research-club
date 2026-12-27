import { z } from "zod";
import type { FormState } from "@/lib/form";

export const line = (missing: string, max = 120) =>
  z.string(missing).trim().min(1, missing).max(max, `Keep this under ${max} characters`);
export const text = (missing: string, max = 3000) => line(missing, max);
export const optional = (max = 200) => z.string().trim().max(max, `Keep this under ${max} characters`).optional().default("");
export const email = z.string("Enter an email address").trim().toLowerCase().max(254, "Enter a valid email address").pipe(z.email("Enter a valid email address"));

/** Typed values, kept so a form can show them again. */
export const typed = (data: FormData) =>
  Object.fromEntries([...data].filter((e): e is [string, string] => typeof e[1] === "string" && !e[0].startsWith("$")));

/** Hidden field that people never see. Returns a refusal when something filled it in. */
import { trapName } from "./trap";
export const trapped = (data: FormData): FormState | null =>
  data.get(trapName) ? { ok: false, message: "We could not accept this form, so nothing was saved. Reload the page and try again.", values: typed(data) } : null;

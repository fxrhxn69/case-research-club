import { z } from "zod";
import { fromDhakaInput } from "./dhaka";

// Building blocks for admin forms. Every value arrives as a string, or is missing.
export const text = (max: number, message = "Fill this in") => z.string({ error: message }).trim().min(1, message).max(max, `Keep this under ${max} characters`);
export const optional = (max: number) => z.string().trim().max(max, `Keep this under ${max} characters`).optional().transform((v) => v || null);
export const isHttp = (v: string) => { try { return ["http:", "https:"].includes(new URL(v).protocol); } catch { return false; } };
const urlMessage = "Use a full address starting with https://";
export const optionalUrl = optional(1000).refine((v) => !v || (/^https?:\/\//i.test(v) && isHttp(v)), urlMessage);
export const checked = z.string().optional().transform((v) => v === "on");
export const id = z.string().min(1).max(100);
/** Empty when adding something new. */
export const optionalId = z.string().max(100).optional().transform((v) => v || null);
export const dateTime = z.string({ error: "Choose a date and time" }).transform((v, ctx) => {
  const d = fromDhakaInput(v);
  if (!d) ctx.addIssue({ code: "custom", message: "Choose a date and time" });
  return d ?? new Date(0);
});
export const optionalDateTime = z.string().optional().transform((v, ctx) => {
  if (!v) return null;
  const d = fromDhakaInput(v);
  if (!d) ctx.addIssue({ code: "custom", message: "This is not a valid date and time" });
  return d;
});
const wholeNumber = (min: number, max: number) => (v: string | null) => v === null || (/^\d{1,9}$/.test(v) && +v >= min && +v <= max);
export const optionalInt = (min: number, max: number) =>
  optional(12).refine(wholeNumber(min, max), `Use a whole number from ${min} to ${max}`).transform((v) => (v === null ? null : Number(v)));
export const int = (min: number, max: number) =>
  text(12).refine(wholeNumber(min, max), `Use a whole number from ${min} to ${max}`).transform(Number);
export const commaList = (maxItems: number) =>
  optional(1000).transform((v) => [...new Set((v ?? "").split(",").map((s) => s.trim()).filter(Boolean))])
    .refine((v) => v.length <= maxItems && v.every((s) => s.length <= 80), `Use up to ${maxItems} items, each under 80 characters`);
/** A list built by RowsEditor and sent as JSON. Rows left completely empty are dropped. */
export const rows = <T extends z.ZodType>(row: T) =>
  z.string().max(60_000).optional().transform((v, ctx) => {
    try {
      const list: unknown = JSON.parse(v || "[]");
      if (Array.isArray(list)) return list.filter((r) => r && typeof r === "object" && Object.values(r).some((x) => typeof x === "string" && x.trim()));
    } catch { /* reported below */ }
    ctx.addIssue({ code: "custom", message: "This list could not be read. Reload the page and try again." });
    return [];
  }).pipe(z.array(row).max(60, "Use up to 60 rows"));
export const cell = (max: number, message: string) => z.string({ error: message }).trim().min(1, message).max(max, `Keep each entry under ${max} characters`);
export const urlCell = z.string({ error: urlMessage }).trim().max(1000).refine((v) => /^https?:\/\//i.test(v) && isHttp(v), urlMessage);

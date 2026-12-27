import type { Role } from "@/db";

export type AiKind = "ask" | "practice";
/** Monthly AI allowance per person. Change limits here only. Months follow Dhaka time. */
export const limits: Record<Role, Record<AiKind, number>> = {
  registered: { ask: 0, practice: 0 },
  member: { ask: 40, practice: 10 },
  alumni: { ask: 15, practice: 4 },
  admin: { ask: 40, practice: 10 },
};
/** Google Gemini. Flash-Lite answers in seconds; larger models took over a minute when tested (December 2026). Set GEMINI_MODEL to change it without editing code. */
export const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
export const MAX_DECK_BYTES = 4 * 1024 * 1024;
/** Stops a very long deck from running up the bill. Counted by the API before the paid call. */
export const MAX_INPUT_TOKENS = 150_000;
export const MAX_QUESTION = 500;
export const MAX_ANSWER = 20_000;
export const MIN_ANSWER = 50;

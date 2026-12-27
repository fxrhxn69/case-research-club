import "server-only";
import { GoogleGenAI } from "@google/genai";

/** The site works without a key: pages explain that AI is off and offer matching material instead. */
export const aiEnabled = () => !!process.env.GEMINI_API_KEY;
let client: GoogleGenAI | undefined;
export const getClient = () => (client ??= new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY }));

/** store: false keeps the exchange out of Google's saved interactions. */
export const common = { store: false, automatic_continuation: false } as const;

/**
 * Stops a call after `ms`, or as soon as `parent` aborts. Uses a real timer: AbortSignal.timeout() inside
 * AbortSignal.any() can be garbage collected before it fires, which left requests hanging. Call clear() when finished.
 */
export function deadline(ms: number, parent?: AbortSignal) {
  const c = new AbortController();
  const stop = () => c.abort(new DOMException("Timed out or stopped", "AbortError"));
  const timer = setTimeout(stop, ms);
  if (parent?.aborted) stop();
  parent?.addEventListener("abort", stop, { once: true });
  return { signal: c.signal, clear: () => { clearTimeout(timer); parent?.removeEventListener("abort", stop); } };
}
/** Two quick retries when Google is briefly unavailable. */
export const retries = { strategy: "attempt-count-backoff", maxRetries: 2 } as const;

/** Logs what is needed to fix a problem, never what the member wrote. */
export function logAiError(where: string, e: unknown) {
  const status = e && typeof e === "object" && "status" in e ? String(e.status) : "";
  console.error(`[ai] ${where}: ${e instanceof Error ? e.name : "unknown error"} ${status}`);
}
/** Browsers send Origin on every POST. Refuse requests that another site started. */
export function sameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin || !URL.canParse(origin)) return false;
  return new URL(origin).host === (req.headers.get("x-forwarded-host") ?? req.headers.get("host"));
}

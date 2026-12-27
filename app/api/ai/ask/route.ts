import { z } from "zod";
import { askStream } from "@/lib/ai/ask";
import { citationFilter } from "@/lib/ai/citations";
import { aiEnabled, deadline, logAiError, sameOrigin } from "@/lib/ai/client";
import { limits, MAX_QUESTION } from "@/lib/ai/config";
import type { AskEvent, AskSource } from "@/lib/ai/events";
import { release, reserve, settle } from "@/lib/ai/usage";
import { retrieve } from "@/lib/casebank/queries";
import { requireAction } from "@/lib/session";
import { allowAi } from "@/lib/throttle";

export const maxDuration = 150;
const input = z.object({ question: z.string().trim().min(5).max(MAX_QUESTION) });
const line = (e: AskEvent) => new TextEncoder().encode(`${JSON.stringify(e)}\n`);
const headers = { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store, no-transform", "X-Accel-Buffering": "no" };
const one = (e: AskEvent, status = 200) => new Response(line(e), { status, headers });

/** Streams one JSON object per line. See lib/ai/events.ts. */
export async function POST(req: Request) {
  const user = await requireAction("member").catch(() => null);
  if (!user || !sameOrigin(req)) return one({ t: "error", message: "Log in as a member to ask a question." }, 403);
  const body = input.safeParse(await req.json().catch(() => null));
  if (!body.success) return one({ t: "error", message: `Write a question of 5 to ${MAX_QUESTION} characters.` }, 400);
  const question = body.data.question.replaceAll("\0", "");

  if (!(await allowAi(user.id))) return one({ t: "error", message: "That is a lot of questions in one hour. Please take a short break." }, 429);
  const found = await retrieve(question);
  if (!found.length) return one({ t: "matches", reason: "none", items: [] });
  const items = found.map(({ kind, slug, title, summary }) => ({ kind, slug, title, summary }));
  if (!aiEnabled()) return one({ t: "matches", reason: "off", items });
  const usageId = await reserve(user.id, user.role, "ask", question);
  if (!usageId) return one({ t: "matches", reason: "limit", limit: limits[user.role].ask, items });

  const abort = new AbortController();
  const out = new ReadableStream<Uint8Array>({
    async start(ctrl) {
      const send = (e: AskEvent) => { if (!abort.signal.aborted) ctrl.enqueue(line(e)); };
      const sources: AskSource[] = [];
      const cite = citationFilter(found.length, (i) => {
        const { kind, slug, title } = found[i];
        sources.push({ kind, slug, title });
        send({ t: "source", v: { kind, slug, title } });
      });
      let text = "", status = "no response";
      let tokens = { inputTokens: 0, outputTokens: 0 };
      const limit = deadline(110_000, abort.signal);
      const add = (v: string) => { if (v) { text += v; send({ t: "text", v }); } };
      send({ t: "text", v: "" }); // opens the stream at once, so the page knows the request arrived
      try {
        for await (const e of await askStream(question, found, limit.signal)) {
          if (e.event_type === "step.delta" && e.delta.type === "text") add(cite.push(e.delta.text));
          else if (e.event_type === "interaction.completed") {
            status = e.interaction.status;
            const u = e.interaction.usage;
            tokens = { inputTokens: u?.total_input_tokens ?? 0, outputTokens: (u?.total_output_tokens ?? 0) + (u?.total_thought_tokens ?? 0) };
          } else if (e.event_type === "error") throw new Error("Stream error");
        }
        add(cite.end());
        // "incomplete" with text means the length limit was reached.
        if (!text.trim() || (status !== "completed" && status !== "incomplete")) {
          console.error(`[ai] ask stopped: ${status}`);
          await release(usageId);
          send({ t: "error", message: "The AI could not answer this. Try wording it differently. It has not counted towards your limit." });
        } else {
          await settle(usageId, { ...tokens, answer: text, sources });
          send({ t: "done", id: usageId, cut: status === "incomplete" });
        }
      } catch (e) {
        if (abort.signal.aborted) {
          // The member closed the page part-way. Google still bills for it, so it counts. Token numbers are estimates.
          await settle(usageId, { inputTokens: tokens.inputTokens || Math.ceil(found.reduce((n, f) => n + f.text.length, 0) / 4), outputTokens: tokens.outputTokens || Math.ceil(text.length / 4), answer: text, sources });
        } else {
          logAiError("ask", e);
          await release(usageId);
          send({ t: "error", message: "The AI is not responding. Please try again in a minute. This has not counted towards your limit." });
        }
      } finally {
        limit.clear();
        if (!abort.signal.aborted) ctrl.close();
      }
    },
    cancel() { abort.abort(); },
  });
  return new Response(out, { headers });
}

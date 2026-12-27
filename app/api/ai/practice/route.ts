import { z } from "zod";
import { getDb, practiceAttempt } from "@/db";
import { sameOrigin } from "@/lib/ai/client";
import { MAX_ANSWER, MAX_DECK_BYTES, MIN_ANSWER } from "@/lib/ai/config";
import { giveFeedback, isPdf } from "@/lib/ai/feedback";
import { getCaseContent } from "@/lib/casebank/queries";
import { requireAction } from "@/lib/session";
import { allowAi } from "@/lib/throttle";

export const maxDuration = 240;
const input = z.object({
  case: z.string().min(1).max(120),
  answer: z.string().trim().min(MIN_ANSWER, `Write at least ${MIN_ANSWER} characters.`).max(MAX_ANSWER, `Keep your answer under ${MAX_ANSWER.toLocaleString("en-GB")} characters.`),
});
const fail = (message: string, status: number) => Response.json({ message }, { status });

/** Saves the attempt first, then asks for feedback, so an answer is never lost to a failed call. */
export async function POST(req: Request) {
  const user = await requireAction("member").catch(() => null);
  if (!user || !sameOrigin(req)) return fail("Log in as a member to practise.", 403);
  if (!(await allowAi(user.id))) return fail("That is a lot of attempts in one hour. Please take a short break.", 429);
  // Refuse oversized uploads before reading them. The extra room is for the answer and form encoding.
  const length = Number(req.headers.get("content-length"));
  if (!length || length > MAX_DECK_BYTES + 200_000) return fail("The deck must be 4 MB or smaller.", 413);
  const form = await req.formData().catch(() => null);
  const body = input.safeParse({ case: form?.get("case"), answer: form?.get("answer") });
  if (!form || !body.success) return fail(body.error?.issues[0]?.message ?? "Please check your answer.", 400);

  const file = form.get("deck");
  let deck: Uint8Array | undefined;
  if (file instanceof File && file.size) {
    if (file.size > MAX_DECK_BYTES) return fail("The deck must be 4 MB or smaller.", 413);
    deck = new Uint8Array(await file.arrayBuffer());
    if (file.type !== "application/pdf" || !isPdf(deck)) return fail("The deck must be a PDF file.", 415);
  }
  const kase = await getCaseContent(body.data.case);
  if (!kase?.body) return fail("This case is not available for practice.", 404);

  const answer = body.data.answer.replaceAll("\0", "");
  const [attempt] = await (await getDb()).insert(practiceAttempt).values({ userId: user.id, caseId: kase.id, answer }).returning({ id: practiceAttempt.id });
  const status = await giveFeedback(user, { id: attempt.id, answer }, kase, deck);
  return Response.json({ id: attempt.id, status });
}

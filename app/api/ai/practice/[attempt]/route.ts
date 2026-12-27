import { and, eq } from "drizzle-orm";
import { caseEntry, getDb, practiceAttempt } from "@/db";
import { sameOrigin } from "@/lib/ai/client";
import { giveFeedback } from "@/lib/ai/feedback";
import { getCaseContent } from "@/lib/casebank/queries";
import { requireAction } from "@/lib/session";
import { allowAi } from "@/lib/throttle";

export const maxDuration = 240;

/** Asks again for feedback on a saved attempt that has none. */
export async function POST(req: Request, { params }: { params: Promise<{ attempt: string }> }) {
  const user = await requireAction("member").catch(() => null);
  if (!user || !sameOrigin(req)) return Response.json({ message: "Log in as a member to practise." }, { status: 403 });
  if (!(await allowAi(user.id))) return Response.json({ message: "That is a lot of attempts in one hour. Please take a short break." }, { status: 429 });
  const { attempt } = await params;
  const [row] = await (await getDb()).select({ id: practiceAttempt.id, answer: practiceAttempt.answer, feedback: practiceAttempt.feedback, slug: caseEntry.slug })
    .from(practiceAttempt).leftJoin(caseEntry, eq(caseEntry.id, practiceAttempt.caseId)).where(and(eq(practiceAttempt.id, attempt), eq(practiceAttempt.userId, user.id)));
  if (!row) return Response.json({ message: "Attempt not found." }, { status: 404 });
  if (row.feedback) return Response.json({ id: row.id, status: "ok" });
  const kase = row.slug ? await getCaseContent(row.slug) : undefined;
  if (!kase) return Response.json({ message: "This case is no longer available, so it cannot be assessed." }, { status: 409 });
  return Response.json({ id: row.id, status: await giveFeedback(user, row, kase) });
}

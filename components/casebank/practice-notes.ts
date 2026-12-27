import type { FeedbackStatus } from "@/lib/ai/feedback";

const notes: Record<Exclude<FeedbackStatus, "ok">, string> = {
  off: "Your answer is saved. AI feedback is not switched on yet.",
  limit: "Your answer is saved. You have used all your feedback for this month, so ask again next month.",
  long: "Your answer is saved, but the deck is too long to review. Try a shorter deck, or ask for feedback on the text alone.",
  failed: "Your answer is saved, but the feedback did not arrive. Please try again. It has not counted towards your limit.",
};
export const noteFor = (v: string | undefined) => (v && v in notes ? notes[v as keyof typeof notes] : undefined);

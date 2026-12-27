import type { aiUsage } from "@/db/schema";
export type AskSource = (typeof aiUsage.$inferSelect)["sources"][number];
/** One line of the Ask response. "[1]" in the text refers to the first source sent, "[2]" to the second, and so on. */
export type AskEvent =
  | { t: "text"; v: string }
  | { t: "source"; v: AskSource }
  | { t: "done"; id: string; cut: boolean }
  | { t: "matches"; reason: "none" | "off" | "limit"; limit?: number; items: (AskSource & { summary: string })[] }
  | { t: "error"; message: string };

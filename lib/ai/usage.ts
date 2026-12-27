import "server-only";
import { and, count, eq, gt, gte, or } from "drizzle-orm";
import { aiUsage, getDb, user, type Role } from "@/db";
import { limits, type AiKind } from "./config";

export type Allowance = Record<AiKind, { used: number; limit: number }>;

const DHAKA = 6 * 36e5; // UTC+6, no daylight saving
function monthStart() {
  const d = new Date(Date.now() + DHAKA);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1) - DHAKA);
}
/**
 * A row is reserved before each call and settled after it, when outputTokens is set. A reservation that was never
 * settled (the server stopped mid-call) stops counting after 10 minutes, so a crash does not cost anyone their allowance.
 */
const counted = (userId: string) => and(
  eq(aiUsage.userId, userId), gte(aiUsage.createdAt, monthStart()),
  or(gt(aiUsage.outputTokens, 0), gte(aiUsage.createdAt, new Date(Date.now() - 6e5))),
);

export async function getAllowance(userId: string, role: Role): Promise<Allowance> {
  const rows = await (await getDb()).select({ kind: aiUsage.kind, n: count() }).from(aiUsage).where(counted(userId)).groupBy(aiUsage.kind);
  const of = (kind: AiKind) => ({ used: rows.find((r) => r.kind === kind)?.n ?? 0, limit: limits[role][kind] });
  return { ask: of("ask"), practice: of("practice") };
}

/** Takes one use, or returns null when none are left. Locks the user's row, so parallel requests cannot overspend. */
export async function reserve(userId: string, role: Role, kind: AiKind, question: string): Promise<string | null> {
  return (await getDb()).transaction(async (tx) => {
    await tx.select({ id: user.id }).from(user).where(eq(user.id, userId)).for("update");
    const [{ n }] = await tx.select({ n: count() }).from(aiUsage).where(and(counted(userId), eq(aiUsage.kind, kind)));
    if (n >= limits[role][kind]) return null;
    const [row] = await tx.insert(aiUsage).values({ userId, kind, question }).returning({ id: aiUsage.id });
    return row.id;
  });
}
export async function settle(id: string, v: { inputTokens: number; outputTokens: number; answer?: string; sources?: (typeof aiUsage.$inferSelect)["sources"] }) {
  await (await getDb()).update(aiUsage).set({ ...v, outputTokens: Math.max(1, v.outputTokens) }).where(eq(aiUsage.id, id));
}
/** Gives the use back after a failed call. */
export async function release(id: string) {
  await (await getDb()).delete(aiUsage).where(eq(aiUsage.id, id));
}

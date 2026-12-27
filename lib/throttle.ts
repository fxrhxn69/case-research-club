import "server-only";
import { createHmac } from "node:crypto";
import { lt, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { getDb, throttle } from "@/db";

/** Counts one use and says whether it is within the limit. One statement, so parallel requests cannot slip past. */
async function hit(name: string, who: string, limit: number, minutes: number) {
  const db = await getDb();
  const key = `${name}:${createHmac("sha256", process.env.BETTER_AUTH_SECRET ?? "").update(who).digest("base64url")}`;
  const resetAt = new Date(Date.now() + minutes * 60_000);
  const [row] = await db.insert(throttle).values({ key, count: 1, resetAt }).onConflictDoUpdate({
    target: throttle.key,
    set: {
      count: sql`case when ${throttle.resetAt} < now() then 1 else ${throttle.count} + 1 end`,
      resetAt: sql`case when ${throttle.resetAt} < now() then excluded.reset_at else ${throttle.resetAt} end`,
    },
  }).returning({ count: throttle.count });
  if (Math.random() < 0.02) await db.delete(throttle).where(lt(throttle.resetAt, new Date()));
  return row.count <= limit;
}

/** Limits a public form by visitor and by the email address typed. Campus networks share one IP, so that limit is generous. */
export async function allowPublicForm(name: string, email: string) {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  const [byIp, byEmail] = await Promise.all([hit(`${name}:ip`, ip, 40, 60), hit(`${name}:email`, email, 5, 60)]);
  return byIp && byEmail;
}
export const tooMany = "Too many attempts from this network or email address. Please try again in an hour.";
/** Caps AI requests per person per hour. Separate from the monthly allowance, which gives failed calls back. */
export const allowAi = (userId: string) => hit("ai", userId, 30, 60);

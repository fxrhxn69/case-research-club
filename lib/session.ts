import "server-only";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getDb, user, type Role } from "@/db";
import { getAuth } from "./auth";

export type CurrentUser = typeof user.$inferSelect;

/**
 * The signed-in user with their live role, or null.
 * ADMIN_EMAILS grants admin, but in production only after the address is verified:
 * otherwise anyone could sign up with an admin's email and get in.
 */
export const getUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await (await getAuth()).api.getSession({ headers: await headers() });
  if (!session) return null;
  const [row] = await (await getDb()).select().from(user).where(eq(user.id, session.user.id));
  if (!row) return null;
  const admins = (process.env.ADMIN_EMAILS ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  const trusted = row.emailVerified || process.env.NODE_ENV !== "production";
  return trusted && admins.includes(row.email.toLowerCase()) ? { ...row, role: "admin" } : row;
});

const rank: Record<Role, number> = { registered: 1, alumni: 2, member: 2, admin: 3 };
/** Level 1: signed in. 2: member or alumni. 3: admin. */
export const hasAccess = (u: CurrentUser | null, level: "registered" | "member" | "admin") => !!u && rank[u.role] >= rank[level];

/** For pages. Signed-out visitors go to login; signed-in users without access go to `/join` (or home for admin). */
export async function requirePage(level: "registered" | "member" | "admin", returnTo: string): Promise<CurrentUser> {
  const u = await getUser();
  if (!u) redirect(`/login?next=${encodeURIComponent(returnTo)}`);
  if (!hasAccess(u, level)) redirect(level === "admin" ? "/" : "/join");
  return u;
}
/** For server actions and route handlers. Throws. EVERY mutation must call this: a page guard does not protect its actions. */
export async function requireAction(level: "registered" | "member" | "admin"): Promise<CurrentUser> {
  const u = await getUser();
  if (!u || !hasAccess(u, level)) throw new Error("Not allowed");
  return u;
}

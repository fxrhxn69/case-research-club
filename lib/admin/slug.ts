import "server-only";
import { eq } from "drizzle-orm";
import type { AnyPgColumn, PgTable } from "drizzle-orm/pg-core";
import { committeeMember, getDb, user } from "@/db";
import { slugify } from "@/lib/format";

async function firstFree(name: string, fallback: string, taken: (s: string) => Promise<boolean>) {
  const base = slugify(name).slice(0, 70) || fallback;
  for (let i = 1; i < 50; i++) {
    const s = i === 1 ? base : `${base}-${i}`;
    if (!(await taken(s))) return s;
  }
  return `${base}-${crypto.randomUUID().slice(0, 8)}`;
}
const exists = async (table: PgTable & { slug: AnyPgColumn }, s: string) =>
  (await (await getDb()).select({ slug: table.slug }).from(table).where(eq(table.slug, s)).limit(1)).length > 0;

export const uniqueSlug = (table: PgTable & { slug: AnyPgColumn }, name: string) =>
  firstFree(name, "item", async (s) => s === "new" || exists(table, s));
/** Committee profiles and member profiles share /people/[name], beside two fixed pages. */
export const uniquePersonSlug = (name: string) =>
  firstFree(name, "member", async (s) => ["committee", "members"].includes(s) || (await exists(user, s)) || exists(committeeMember, s));

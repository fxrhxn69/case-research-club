/**
 * Prepares a new database: labelled sample content if it is empty, and accounts for ADMIN_EMAILS.
 * Prints a one-time link for each new admin to choose a password. Creating these accounts here also stops
 * anyone else from registering an admin's address first.
 * Needs DATABASE_URL, ADMIN_EMAILS and SITE_URL. Run: npm run bootstrap
 */
import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import type { PgliteDatabase } from "drizzle-orm/pglite";
import { Pool } from "pg";
import * as schema from "../db/schema";
import { seed } from "../db/seed";

const { DATABASE_URL, ADMIN_EMAILS = "", SITE_URL } = process.env;
if (!DATABASE_URL || !SITE_URL) throw new Error("DATABASE_URL and SITE_URL are required");
const pool = new Pool({ connectionString: DATABASE_URL });
const db = drizzle(pool, { schema }) as unknown as PgliteDatabase<typeof schema>;

await seed(db);
// Nobody should send personal details to an event that is not real.
await db.update(schema.event).set({ registrationClosesAt: null }).where(eq(schema.event.sample, true));
for (const email of ADMIN_EMAILS.split(",").map((e) => e.trim().toLowerCase()).filter(Boolean)) {
  const [found] = await db.select({ id: schema.user.id }).from(schema.user).where(eq(schema.user.email, email));
  if (found) { console.log("An admin account already exists; skipped."); continue; }
  const id = randomBytes(24).toString("base64url");
  const token = randomBytes(24).toString("base64url");
  await db.transaction(async (tx) => {
    await tx.insert(schema.user).values({ id, name: "CRC admin", email, emailVerified: true });
    await tx.insert(schema.verification).values({
      id: randomBytes(24).toString("base64url"), identifier: `reset-password:${token}`, value: id, expiresAt: new Date(Date.now() + 72 * 3600_000),
    });
  });
  console.log(`Choose the admin password within 72 hours: ${SITE_URL}/reset-password?token=${token}`);
}
await pool.end();

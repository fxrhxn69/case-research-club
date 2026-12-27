import "server-only";
import type { PgliteDatabase } from "drizzle-orm/pglite";
import * as schema from "./schema";

type Db = PgliteDatabase<typeof schema>;

// Postgres when DATABASE_URL is set. Otherwise an embedded Postgres in .data, for local development only.
async function connect(): Promise<Db> {
  if (process.env.DATABASE_URL) {
    const { drizzle } = await import("drizzle-orm/node-postgres");
    const { Pool } = await import("pg");
    // Same query API as PGlite, so one type is used throughout.
    return drizzle(new Pool({ connectionString: process.env.DATABASE_URL, max: 5 }), { schema }) as unknown as Db;
  }
  if (process.env.VERCEL) throw new Error("DATABASE_URL is required when deployed");
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  const { mkdirSync } = await import("node:fs");
  mkdirSync(".data", { recursive: true });
  const db = drizzle(new PGlite(".data/pg"), { schema });
  await migrate(db, { migrationsFolder: "db/migrations" });
  const { seed } = await import("./seed");
  await seed(db);
  return db;
}

const store = globalThis as unknown as { __crcDb?: Promise<Db> };
/** `const db = await getDb()`. One connection per process, kept across hot reloads. */
export const getDb = () => (store.__crcDb ??= connect().catch((e) => { store.__crcDb = undefined; throw e; }));
export * from "./schema";

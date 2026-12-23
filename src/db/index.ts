import path from "node:path";
import fs from "node:fs";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "./schema";

export type DB = PgDatabase<PgQueryResultHKT, typeof schema>;

export async function openDatabase(url = process.env.DATABASE_URL, dataDir = path.join(process.cwd(), ".data", "pglite")): Promise<DB> {
  const migrationsFolder = path.join(process.cwd(), "drizzle");
  if (url) {
    const { Pool } = (await import("pg")).default;
    const { drizzle } = await import("drizzle-orm/node-postgres");
    const { migrate } = await import("drizzle-orm/node-postgres/migrator");
    const db = drizzle(new Pool({ connectionString: url, max: 10 }), { schema });
    await migrate(db, { migrationsFolder });
    return db as unknown as DB;
  }
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  if (!dataDir.startsWith("memory:")) fs.mkdirSync(path.dirname(dataDir), { recursive: true });
  const db = drizzle(new PGlite(dataDir), { schema });
  await migrate(db, { migrationsFolder });
  return db as unknown as DB;
}

// One connection per server process, shared across bundles and hot reloads.
const store = globalThis as unknown as { __scl_db?: Promise<DB> };
export function getDb(): Promise<DB> {
  if (!store.__scl_db) {
    store.__scl_db = openDatabase().catch((error) => {
      store.__scl_db = undefined;
      throw error;
    });
  }
  return store.__scl_db;
}
export { schema };

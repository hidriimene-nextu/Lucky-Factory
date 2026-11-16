import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";

const dbDir = fileURLToPath(new URL("../../", import.meta.url));
export const readSql = (name: string): string => readFileSync(`${dbDir}${name}`, "utf8");

/** Fresh in-memory DB with schema.sql then seed.sql applied. */
export async function seededDb(): Promise<PGlite> {
  const db = new PGlite();
  await db.exec(readSql("schema.sql"));
  await db.exec(readSql("seed.sql"));
  return db;
}

export async function rows<T = Record<string, unknown>>(db: PGlite, sql: string, params: unknown[] = []): Promise<T[]> {
  return (await db.query<T>(sql, params)).rows;
}

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { closeDb, createDb, getDb, type Db } from "@lf/db/connection";

const opened: Db[] = [];
const tmpDirs: string[] = [];

async function count(db: Db, table: string): Promise<number> {
  const { rows } = await db.query<{ n: number | string }>(`SELECT COUNT(*)::int AS n FROM ${table}`);
  return Number(rows[0]!.n);
}

beforeEach(() => {
  delete process.env.DATABASE_URL;
  process.env.LF_PGLITE_DIR = "memory://";
});

afterEach(async () => {
  while (opened.length) await opened.pop()!.close().catch(() => {});
  await closeDb();
  for (const d of tmpDirs.splice(0)) fs.rmSync(d, { recursive: true, force: true });
});

describe("createDb (pglite)", () => {
  it("auto-initializes an in-memory database with schema and seed", async () => {
    const db = await createDb({ dataDir: "memory://" });
    opened.push(db);
    expect(db.kind).toBe("pglite");
    expect(await count(db, "products")).toBe(12);
    expect(await count(db, "bag_models")).toBe(4);
  });

  it("autoInit false creates no tables", async () => {
    const db = await createDb({ dataDir: "memory://", autoInit: false });
    opened.push(db);
    const { rows } = await db.query<{ t: string | null }>(
      "SELECT to_regclass('public.bag_models')::text AS t",
    );
    expect(rows[0]!.t).toBeNull();
  });

  it("does not re-seed an already initialized dataDir", async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "lf-pglite-"));
    tmpDirs.push(dir);
    const first = await createDb({ dataDir: dir });
    expect(await count(first, "products")).toBe(12);
    await first.close();
    const second = await createDb({ dataDir: dir });
    opened.push(second);
    expect(await count(second, "products")).toBe(12);
    expect(await count(second, "bag_models")).toBe(4);
  });

  it("query supports positional params", async () => {
    const db = await createDb({ dataDir: "memory://", autoInit: false });
    opened.push(db);
    const { rows } = await db.query<{ a: number; b: string }>("SELECT $1::int AS a, $2::text AS b", [
      41,
      "hello",
    ]);
    expect(rows).toEqual([{ a: 41, b: "hello" }]);
  });

  it("exec runs multi-statement SQL", async () => {
    const db = await createDb({ dataDir: "memory://", autoInit: false });
    opened.push(db);
    await db.exec("CREATE TABLE t (x int); INSERT INTO t VALUES (1), (2);");
    expect(await count(db, "t")).toBe(2);
  });
});

describe("getDb singleton", () => {
  it("returns the same instance on sequential calls", async () => {
    const a = await getDb();
    const b = await getDb();
    expect(a.kind).toBe("pglite");
    expect(b).toBe(a);
  });

  it("returns the same instance on concurrent calls", async () => {
    const [a, b, c] = await Promise.all([getDb(), getDb(), getDb()]);
    expect(b).toBe(a);
    expect(c).toBe(a);
  });

  it("closeDb resets the singleton", async () => {
    const a = await getDb();
    await closeDb();
    const b = await getDb();
    expect(b).not.toBe(a);
    expect(await count(b, "bag_models")).toBe(4);
  });
});

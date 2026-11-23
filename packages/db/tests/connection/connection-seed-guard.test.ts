import { afterEach, describe, expect, it, vi } from "vitest";

const execedSql = vi.hoisted(() => [] as string[]);

vi.mock("pg", () => {
  class Pool {
    constructor(_opts: unknown) {}
    async query(sql: string) {
      // First call: ensureInitialized checks whether bag_models already exists.
      if (/to_regclass/i.test(sql)) {
        return { rows: [{ to_regclass: null }] };
      }
      // Any other query is a schema/seed script being executed.
      execedSql.push(sql);
      return { rows: [] };
    }
    async connect() {
      return { query: this.query.bind(this), release() {} };
    }
    async end() {}
    on() {
      return this;
    }
  }
  return { default: { Pool }, Pool };
});

import { closeDb, getDb } from "@lf/db/connection";

function ranSchema(): boolean {
  return execedSql.some((sql) => /CREATE TABLE bag_models/i.test(sql));
}

function ranSeed(): boolean {
  return execedSql.some((sql) => /INSERT INTO users/i.test(sql));
}

afterEach(async () => {
  await closeDb();
  delete process.env.DATABASE_URL;
  delete process.env.LF_SEED_DEMO_DATA;
  execedSql.length = 0;
});

describe("ensureInitialized seed guard (pg driver)", () => {
  it("runs schema.sql but not seed.sql without LF_SEED_DEMO_DATA", async () => {
    process.env.DATABASE_URL = "postgres://user:pw@localhost:5432/lf";
    const db = await getDb();
    expect(db.kind).toBe("pg");
    expect(ranSchema()).toBe(true);
    expect(ranSeed()).toBe(false);
  });

  it("runs both schema.sql and seed.sql when LF_SEED_DEMO_DATA=true", async () => {
    process.env.DATABASE_URL = "postgres://user:pw@localhost:5432/lf";
    process.env.LF_SEED_DEMO_DATA = "true";
    const db = await getDb();
    expect(db.kind).toBe("pg");
    expect(ranSchema()).toBe(true);
    expect(ranSeed()).toBe(true);
  });

  it("does not seed when LF_SEED_DEMO_DATA is set to something other than 'true'", async () => {
    process.env.DATABASE_URL = "postgres://user:pw@localhost:5432/lf";
    process.env.LF_SEED_DEMO_DATA = "false";
    const db = await getDb();
    expect(db.kind).toBe("pg");
    expect(ranSchema()).toBe(true);
    expect(ranSeed()).toBe(false);
  });
});

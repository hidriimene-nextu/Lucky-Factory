import { afterEach, describe, expect, it, vi } from "vitest";

const poolCalls = vi.hoisted(() => [] as unknown[]);

vi.mock("pg", () => {
  class Pool {
    constructor(opts: unknown) {
      poolCalls.push(opts);
    }
    async query(sql: string) {
      // Report bag_models as existing so no schema/seed is attempted.
      if (/to_regclass|information_schema|pg_tables|bag_models/i.test(sql)) {
        return { rows: [{ exists: true, t: "bag_models", to_regclass: "bag_models", n: 1, count: 1 }] };
      }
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

afterEach(async () => {
  await closeDb();
  delete process.env.DATABASE_URL;
  poolCalls.length = 0;
});

describe("createPgDb SSL configuration", () => {
  it("enables SSL (rejectUnauthorized: false) for a Supabase host", async () => {
    process.env.DATABASE_URL = "postgres://user:pw@db.abcproject.supabase.com:6543/postgres";
    const db = await getDb();
    expect(db.kind).toBe("pg");
    expect(poolCalls[0]).toMatchObject({ ssl: { rejectUnauthorized: false } });
  });

  it("enables SSL when the URL carries sslmode=require", async () => {
    process.env.DATABASE_URL = "postgres://user:pw@db.example.com:5432/lf?sslmode=require";
    const db = await getDb();
    expect(db.kind).toBe("pg");
    expect(poolCalls[0]).toMatchObject({ ssl: { rejectUnauthorized: false } });
  });

  it("does not enable SSL for a plain local connection", async () => {
    process.env.DATABASE_URL = "postgres://user:pw@localhost:5432/lf";
    const db = await getDb();
    expect(db.kind).toBe("pg");
    const opts = poolCalls[0] as Record<string, unknown>;
    expect(opts.ssl).toBeFalsy();
  });
});

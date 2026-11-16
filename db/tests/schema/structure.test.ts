import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { freshDb, insertBagModel, insertCustomization, insertOrder, insertProduct, insertUser } from "./helpers";

let db: PGlite;
beforeAll(async () => { db = await freshDb(); }, 60_000);
afterAll(async () => { await db?.close(); });

const TABLES = [
  "users", "bag_models", "fabrics", "products", "orders",
  "customization_requests", "order_items", "order_status_history",
];

const KEY_COLUMNS: Record<string, string[]> = {
  users: ["id", "email", "name", "role", "created_at"],
  bag_models: ["id", "slug", "name", "description", "base_price", "width_cm", "height_cm", "depth_cm", "min_fabric_cm2", "handle_options", "image_key"],
  fabrics: ["id", "slug", "name", "material", "tier", "color", "story", "origin"],
  products: ["id", "slug", "name", "description", "story", "price", "material", "fabric_id", "bag_model_id", "stock", "is_unique", "badges", "image_keys", "created_at"],
  orders: ["id", "user_id", "email", "customer_name", "country", "subtotal", "shipping", "total", "status", "stripe_session_id", "created_at", "updated_at"],
  customization_requests: ["id", "image_url", "analysis", "preview_url", "bag_model_id", "options", "price", "status", "review_note", "created_at", "reviewed_at"],
  order_items: ["id", "order_id", "kind", "product_id", "customization_id", "name", "unit_price", "quantity"],
  order_status_history: ["id", "order_id", "from_status", "to_status", "changed_at"],
};

async function columns(table: string): Promise<Map<string, { data_type: string; is_nullable: string }>> {
  const r = await db.query<{ column_name: string; data_type: string; is_nullable: string }>(
    `select column_name, data_type, is_nullable from information_schema.columns
     where table_schema = 'public' and table_name = $1`,
    [table],
  );
  return new Map(r.rows.map((c) => [c.column_name, c]));
}

describe("tables exist", () => {
  for (const t of TABLES) {
    it(`table ${t} exists`, async () => {
      const r = await db.query(
        `select 1 from information_schema.tables where table_schema='public' and table_name=$1`,
        [t],
      );
      expect(r.rows).toHaveLength(1);
    });
  }
});

describe("key columns exist", () => {
  for (const [t, cols] of Object.entries(KEY_COLUMNS)) {
    it(`${t} has columns ${cols.join(", ")}`, async () => {
      const got = await columns(t);
      expect([...got.keys()].sort()).toEqual(expect.arrayContaining(cols.slice().sort()));
    });
  }
});

describe("column types and defaults", () => {
  it("every table has a uuid id primary key", async () => {
    for (const t of TABLES) {
      const c = (await columns(t)).get("id");
      expect(c?.data_type, t).toBe("uuid");
      const pk = await db.query<{ column_name: string }>(
        `select kcu.column_name from information_schema.table_constraints tc
         join information_schema.key_column_usage kcu
           on tc.constraint_name = kcu.constraint_name and tc.table_schema = kcu.table_schema
         where tc.table_schema='public' and tc.table_name=$1 and tc.constraint_type='PRIMARY KEY'`,
        [t],
      );
      expect(pk.rows.map((r) => r.column_name), t).toEqual(["id"]);
    }
  });

  it("timestamp columns are timestamptz", async () => {
    const pairs: [string, string][] = [
      ["users", "created_at"], ["products", "created_at"], ["orders", "created_at"],
      ["orders", "updated_at"], ["customization_requests", "created_at"],
      ["customization_requests", "reviewed_at"], ["order_status_history", "changed_at"],
    ];
    for (const [t, c] of pairs) {
      expect((await columns(t)).get(c)?.data_type, `${t}.${c}`).toBe("timestamp with time zone");
    }
  });

  it("analysis and options are jsonb; array columns are arrays", async () => {
    const cr = await columns("customization_requests");
    expect(cr.get("analysis")?.data_type).toBe("jsonb");
    expect(cr.get("options")?.data_type).toBe("jsonb");
    expect((await columns("bag_models")).get("handle_options")?.data_type).toBe("ARRAY");
    const p = await columns("products");
    expect(p.get("badges")?.data_type).toBe("ARRAY");
    expect(p.get("image_keys")?.data_type).toBe("ARRAY");
  });

  it("nullable columns per spec", async () => {
    expect((await columns("orders")).get("user_id")?.is_nullable).toBe("YES");
    expect((await columns("orders")).get("stripe_session_id")?.is_nullable).toBe("YES");
    expect((await columns("orders")).get("email")?.is_nullable).toBe("NO");
    expect((await columns("fabrics")).get("origin")?.is_nullable).toBe("YES");
    expect((await columns("order_status_history")).get("from_status")?.is_nullable).toBe("YES");
    expect((await columns("order_status_history")).get("to_status")?.is_nullable).toBe("NO");
    expect((await columns("customization_requests")).get("preview_url")?.is_nullable).toBe("YES");
    expect((await columns("customization_requests")).get("image_url")?.is_nullable).toBe("NO");
    expect((await columns("customization_requests")).get("analysis")?.is_nullable).toBe("NO");
    expect((await columns("bag_models")).get("handle_options")?.is_nullable).toBe("NO");
    expect((await columns("products")).get("image_keys")?.is_nullable).toBe("NO");
    expect((await columns("users")).get("email")?.is_nullable).toBe("NO");
  });

  it("user defaults: generated uuid, role 'client', created_at set", async () => {
    const id = await insertUser(db, { role: "client" });
    await db.query("insert into users (email) values ('d@example.com')");
    const r = await db.query<{ id: string; role: string; created_at: Date }>(
      "select id, role, created_at from users where email='d@example.com'",
    );
    expect(id).toMatch(/^[0-9a-f-]{36}$/);
    expect(r.rows[0]!.role).toBe("client");
    expect(r.rows[0]!.created_at).toBeTruthy();
  });

  it("product defaults: stock 0, is_unique true, badges empty", async () => {
    const fabricId = (await db.query<{ id: string }>(
      "insert into fabrics (slug, name, material, tier, color, story) values ('def-fab','F','lin','rare','beige','s') returning id",
    )).rows[0]!.id;
    const bagId = await insertBagModel(db);
    await db.query(
      `insert into products (slug, name, description, story, price, material, fabric_id, bag_model_id, image_keys)
       values ('def-prod','P','d','s',1000,'lin',$1,$2,'{a.jpg}')`,
      [fabricId, bagId],
    );
    const r = await db.query<{ stock: number; is_unique: boolean; badges: string[] }>(
      "select stock, is_unique, badges from products where slug='def-prod'",
    );
    expect(r.rows[0]).toEqual({ stock: 0, is_unique: true, badges: [] });
    void insertProduct;
  });

  it("order defaults: status pending_payment, timestamps set", async () => {
    await db.query(
      "insert into orders (email, customer_name, country, subtotal, shipping, total) values ('o@example.com','O','FR',100,0,100)",
    );
    const r = await db.query<{ status: string; created_at: Date; updated_at: Date }>(
      "select status, created_at, updated_at from orders where email='o@example.com'",
    );
    expect(r.rows[0]!.status).toBe("pending_payment");
    expect(r.rows[0]!.created_at).toBeTruthy();
    expect(r.rows[0]!.updated_at).toBeTruthy();
    void insertOrder;
  });

  it("customization defaults: status pending_review, options {}", async () => {
    const bagId = await insertBagModel(db);
    const r = await db.query<{ status: string; options: unknown }>(
      `insert into customization_requests (image_url, analysis, bag_model_id, price)
       values ('https://x/y.jpg', '{}'::jsonb, $1, 100) returning status, options`,
      [bagId],
    );
    expect(r.rows[0]).toEqual({ status: "pending_review", options: {} });
    void insertCustomization;
  });
});

describe("indexes", () => {
  const cases: [string, string][] = [
    ["products", "slug"],
    ["orders", "status"],
    ["orders", "created_at"],
    ["customization_requests", "status"],
  ];
  for (const [t, c] of cases) {
    it(`index on ${t}(${c})`, async () => {
      const r = await db.query<{ indexdef: string }>(
        "select indexdef from pg_indexes where schemaname='public' and tablename=$1",
        [t],
      );
      const re = new RegExp(`\\(\\s*"?${c}"?\\s*(asc|desc)?\\s*\\)`, "i");
      expect(r.rows.some((i) => re.test(i.indexdef)), r.rows.map((i) => i.indexdef).join("\n")).toBe(true);
    });
  }
});

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";

export const SCHEMA_PATH = fileURLToPath(new URL("../../schema.sql", import.meta.url));
export const README_PATH = fileURLToPath(new URL("../../README.md", import.meta.url));

export const readSchema = (): string => readFileSync(SCHEMA_PATH, "utf8");

export async function freshDb(): Promise<PGlite> {
  const db = new PGlite();
  await db.exec(readSchema());
  return db;
}

export const ORDER_STATUSES = [
  "pending_payment",
  "paid",
  "awaiting_garment",
  "garment_received",
  "in_production",
  "shipped",
  "delivered",
  "cancelled",
] as const;

type Row = { id: string };

let n = 0;
const uniq = (p: string): string => `${p}-${Date.now()}-${++n}`;

export async function insertUser(db: PGlite, over: Record<string, unknown> = {}): Promise<string> {
  const v = { email: `${uniq("u")}@example.com`, name: "Alice", role: "client", ...over };
  const r = await db.query<Row>(
    "insert into users (email, name, role) values ($1,$2,$3) returning id",
    [v.email, v.name, v.role],
  );
  return r.rows[0]!.id;
}

export async function insertBagModel(db: PGlite, over: Record<string, unknown> = {}): Promise<string> {
  const v = {
    slug: uniq("bag"),
    name: "Tote",
    description: "Un tote",
    base_price: 8900,
    width_cm: 35,
    height_cm: 40,
    depth_cm: 12.5,
    min_fabric_cm2: 2400,
    handle_options: ["courte", "longue"],
    image_key: "bags/tote.jpg",
    ...over,
  };
  const r = await db.query<Row>(
    `insert into bag_models (slug, name, description, base_price, width_cm, height_cm, depth_cm, min_fabric_cm2, handle_options, image_key)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) returning id`,
    [v.slug, v.name, v.description, v.base_price, v.width_cm, v.height_cm, v.depth_cm, v.min_fabric_cm2, v.handle_options, v.image_key],
  );
  return r.rows[0]!.id;
}

export async function insertFabric(db: PGlite, over: Record<string, unknown> = {}): Promise<string> {
  const v = {
    slug: uniq("fab"),
    name: "Jean brut",
    material: "jean",
    tier: "standard",
    color: "indigo",
    story: "Un vieux jean",
    origin: null,
    ...over,
  };
  const r = await db.query<Row>(
    `insert into fabrics (slug, name, material, tier, color, story, origin)
     values ($1,$2,$3,$4,$5,$6,$7) returning id`,
    [v.slug, v.name, v.material, v.tier, v.color, v.story, v.origin],
  );
  return r.rows[0]!.id;
}

export async function insertProduct(db: PGlite, over: Record<string, unknown> = {}): Promise<string> {
  const fabric_id = over.fabric_id ?? (await insertFabric(db));
  const bag_model_id = over.bag_model_id ?? (await insertBagModel(db));
  const v = {
    slug: uniq("prod"),
    name: "Sac Indigo",
    description: "Pièce unique",
    story: "Né d'un jean",
    price: 12900,
    material: "jean",
    stock: 1,
    is_unique: true,
    badges: ["nouveau"],
    image_keys: ["products/a.jpg"],
    ...over,
    fabric_id,
    bag_model_id,
  };
  const r = await db.query<Row>(
    `insert into products (slug, name, description, story, price, material, fabric_id, bag_model_id, stock, is_unique, badges, image_keys)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) returning id`,
    [v.slug, v.name, v.description, v.story, v.price, v.material, v.fabric_id, v.bag_model_id, v.stock, v.is_unique, v.badges, v.image_keys],
  );
  return r.rows[0]!.id;
}

export async function insertOrder(db: PGlite, over: Record<string, unknown> = {}): Promise<string> {
  const v = {
    user_id: null,
    email: "buyer@example.com",
    customer_name: "Bob",
    country: "FR",
    subtotal: 12900,
    shipping: 500,
    total: 13400,
    status: "pending_payment",
    ...over,
  };
  const r = await db.query<Row>(
    `insert into orders (user_id, email, customer_name, country, subtotal, shipping, total, status)
     values ($1,$2,$3,$4,$5,$6,$7,$8) returning id`,
    [v.user_id, v.email, v.customer_name, v.country, v.subtotal, v.shipping, v.total, v.status],
  );
  return r.rows[0]!.id;
}

export async function insertCustomization(db: PGlite, over: Record<string, unknown> = {}): Promise<string> {
  const bag_model_id = over.bag_model_id ?? (await insertBagModel(db));
  const v = {
    image_url: "https://example.com/garment.jpg",
    analysis: JSON.stringify({ material: "jean" }),
    bag_model_id,
    options: JSON.stringify({ handle: "courte" }),
    price: 15900,
    status: "pending_review",
    ...over,
  };
  const r = await db.query<Row>(
    `insert into customization_requests (image_url, analysis, bag_model_id, options, price, status)
     values ($1,$2::jsonb,$3,$4::jsonb,$5,$6) returning id`,
    [v.image_url, v.analysis, v.bag_model_id, v.options, v.price, v.status],
  );
  return r.rows[0]!.id;
}

export async function insertOrderItem(db: PGlite, over: Record<string, unknown> = {}): Promise<string> {
  const v = {
    order_id: null,
    kind: "product",
    product_id: null,
    customization_id: null,
    name: "Sac Indigo",
    unit_price: 12900,
    quantity: 1,
    ...over,
  };
  const r = await db.query<Row>(
    `insert into order_items (order_id, kind, product_id, customization_id, name, unit_price, quantity)
     values ($1,$2,$3,$4,$5,$6,$7) returning id`,
    [v.order_id, v.kind, v.product_id, v.customization_id, v.name, v.unit_price, v.quantity],
  );
  return r.rows[0]!.id;
}

export async function insertHistory(db: PGlite, order_id: string, to_status = "paid", from_status: string | null = "pending_payment"): Promise<string> {
  const r = await db.query<Row>(
    "insert into order_status_history (order_id, from_status, to_status) values ($1,$2,$3) returning id",
    [order_id, from_status, to_status],
  );
  return r.rows[0]!.id;
}

import { getDb } from "@lf/db/connection";

export const TOTE_LIN = "d0000000-0000-4000-8000-000000000006"; // 18000, stock 2, not unique
export const CHEAP = "d0000000-0000-4000-8000-0000000000c1"; // inserted by insertCheapProduct: 3000

export const ADDRESS = {
  fullName: "Client Test",
  line1: "12 rue des Capucins",
  line2: "Bât. B",
  city: "Bordeaux",
  postalCode: "33000",
  country: "FR",
};

export function useMemoryDb(): void {
  delete process.env.DATABASE_URL;
  delete process.env.STRIPE_SECRET_KEY;
  process.env.LF_PGLITE_DIR = "memory://";
}

export async function insertCheapProduct(): Promise<void> {
  const db = await getDb();
  await db.query(
    `INSERT INTO products (id, slug, name, price, material, fabric_id, bag_model_id, stock, is_unique, image_keys)
     SELECT $1::uuid, 'test-cheap', 'Test Cheap', 3000, material, fabric_id, bag_model_id, 10, false, image_keys
       FROM products WHERE id = $2::uuid`,
    [CHEAP, TOTE_LIN],
  );
}

export function checkoutRequest(body: unknown): Request {
  return new Request("http://localhost:3000/api/checkout", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

export function checkoutBody(extra: Record<string, unknown> = {}) {
  return {
    items: [{ kind: "product", productId: TOTE_LIN, quantity: 1 }],
    customer: { email: "client@example.fr", name: "Client Test" },
    country: "FR",
    ...extra,
  };
}

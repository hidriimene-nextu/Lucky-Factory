import { createHmac } from "node:crypto";
import { getDb } from "@lf/db/connection";

export const TOTE_LIN = "d0000000-0000-4000-8000-000000000006"; // 18000, stock 2, not unique
export const CHEAP = "d0000000-0000-4000-8000-0000000000c1"; // inserted by insertCheapProduct: 3000

/** Seeded client account (Camille Dubois) used to simulate a signed-in customer. */
export const CHECKOUT_USER_ID = "a0000000-0000-4000-8000-000000000002";

/** Secret the test suite signs session cookies with; set it via `process.env.SESSION_SECRET` in `beforeEach`. */
export const TEST_SESSION_SECRET = "test-session-secret";

function toBase64Url(buf: Buffer): string {
  return buf.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** Builds a valid `lf_session` cookie value (same format as `lib/auth.ts`'s `createSessionToken`). */
export function sessionCookie(userId: string = CHECKOUT_USER_ID, secret: string = TEST_SESSION_SECRET): string {
  const exp = Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 30;
  const payload = toBase64Url(Buffer.from(JSON.stringify({ userId, exp })));
  const signature = toBase64Url(createHmac("sha256", secret).update(payload).digest());
  return `lf_session=${payload}.${signature}`;
}

export const ADDRESS = {
  fullName: "Client Test",
  line1: "12 rue des Capucins",
  line2: "Bât. B",
  city: "Bordeaux",
  postalCode: "33000",
  country: "US",
};

export function useMemoryDb(): void {
  delete process.env.DATABASE_URL;
  delete process.env.STRIPE_SECRET_KEY;
  process.env.LF_PGLITE_DIR = "memory://";
  process.env.SESSION_SECRET = TEST_SESSION_SECRET;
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

/**
 * Builds a POST /api/checkout request. A request carries a signed-in
 * customer's session cookie by default (checkout now requires an account);
 * pass `signedIn: false` to simulate a guest request instead.
 */
export function checkoutRequest(body: unknown, options: { signedIn?: boolean } = {}): Request {
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (options.signedIn !== false) headers["cookie"] = sessionCookie();
  return new Request("http://localhost:3000/api/checkout", {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
}

export function checkoutBody(extra: Record<string, unknown> = {}) {
  return {
    items: [{ kind: "product", productId: TOTE_LIN, quantity: 1 }],
    customer: { email: "client@example.fr", name: "Client Test" },
    country: "US",
    ...extra,
  };
}

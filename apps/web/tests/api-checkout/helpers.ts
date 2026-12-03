import { createHmac } from "node:crypto";

export const TOTE_LIN = "d0000000-0000-4000-8000-000000000006"; // 18000, stock 2
export const PAPILLONS = "d0000000-0000-4000-8000-000000000009"; // 13900, stock 1
export const SOLD_OUT = "d0000000-0000-4000-8000-000000000001"; // stock 0
export const UNKNOWN = "d0000000-0000-4000-8000-000000000099";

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

/**
 * Builds a POST /api/checkout request. A request carries a signed-in
 * customer's session cookie by default (checkout now requires an account);
 * pass `signedIn: false` to simulate a guest request instead.
 */
export function checkoutRequest(
  body: unknown,
  url = "http://localhost:3000/api/checkout",
  options: { signedIn?: boolean } = {},
): Request {
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (options.signedIn !== false) headers["cookie"] = sessionCookie();
  return new Request(url, {
    method: "POST",
    headers,
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

export function body(items: unknown[], extra: Record<string, unknown> = {}) {
  return {
    items,
    customer: { email: "client@example.fr", name: "Client Test" },
    country: "US",
    shippingAddress: {
      fullName: "Client Test",
      line1: "12 rue des Capucins",
      city: "Bordeaux",
      postalCode: "33000",
      country: "US",
    },
    ...extra,
  };
}

import { afterEach, beforeEach, describe, expect, it } from "vitest";
import Stripe from "stripe";
import { closeDb, getDb } from "@lf/db/connection";
import { createOrder, getOrder } from "@lf/db/orders";
import { POST } from "../../app/api/stripe-webhook/route";

const SECRET = "whsec_test";
const IN_STOCK = "d0000000-0000-4000-8000-000000000002"; // stock 1 in seed
const UNKNOWN = "00000000-0000-4000-8000-0000000000ff";

const signer = new Stripe("sk_test_x");

beforeEach(() => {
  delete process.env.DATABASE_URL;
  process.env.STRIPE_SECRET_KEY = "sk_test_x";
  process.env.STRIPE_WEBHOOK_SECRET = SECRET;
  process.env.LF_PGLITE_DIR = "memory://";
});

afterEach(async () => {
  await closeDb();
});

async function pendingOrderId(): Promise<string> {
  const order = await createOrder({
    items: [{ kind: "product", productId: IN_STOCK, quantity: 1 }],
    customer: { email: "client@example.com", name: "Client Test" },
    country: "US",
  });
  expect(order.status).toBe("pending_payment");
  return order.id;
}

function event(type: string, object: Record<string, unknown>, id = "evt_test_1"): string {
  return JSON.stringify({
    id,
    object: "event",
    api_version: "2024-06-20",
    created: Math.floor(Date.now() / 1000),
    type,
    data: { object },
    livemode: false,
    pending_webhooks: 1,
    request: { id: null, idempotency_key: null },
  });
}

function completed(orderId: string): string {
  return event("checkout.session.completed", {
    id: "cs_test_1",
    object: "checkout.session",
    metadata: { orderId },
    payment_status: "paid",
  });
}

function signedRequest(payload: string, secret = SECRET): Request {
  const header = signer.webhooks.generateTestHeaderString({ payload, secret });
  return new Request("http://localhost/api/stripe-webhook", {
    method: "POST",
    headers: { "content-type": "application/json", "stripe-signature": header },
    body: payload,
  });
}

async function historyCount(orderId: string, to: string): Promise<number> {
  const db = await getDb();
  const { rows } = await db.query<{ n: number | string }>(
    "SELECT count(*)::int AS n FROM order_status_history WHERE order_id = $1 AND to_status = $2",
    [orderId, to],
  );
  return Number(rows[0].n);
}

const FRENCH_ACCENTS = /[éèàêç]/i;
const FRENCH_WORDS = /format non|vêtement|tissu|requête|erreur|introuvable|désolé|manquante|invalide\b/i;

function expectEnglish(message: unknown): void {
  expect(typeof message).toBe("string");
  expect(message as string).not.toMatch(FRENCH_ACCENTS);
  expect(message as string).not.toMatch(FRENCH_WORDS);
}

describe("POST /api/stripe-webhook", () => {
  it("returns 503 with an error when STRIPE_WEBHOOK_SECRET is unset", async () => {
    delete process.env.STRIPE_WEBHOOK_SECRET;
    const res = await POST(signedRequest(event("checkout.session.completed", { metadata: {} })));
    expect(res.status).toBe(503);
    expectEnglish((await res.json()).error);
  });

  it("returns 400 with an error on an invalid signature", async () => {
    const id = await pendingOrderId();
    const res = await POST(signedRequest(completed(id), "whsec_wrong"));
    expect(res.status).toBe(400);
    expectEnglish((await res.json()).error);
    expect((await getOrder(id))?.status).toBe("pending_payment");
  });

  it("returns 400 with an error when the stripe-signature header is missing", async () => {
    const id = await pendingOrderId();
    const res = await POST(
      new Request("http://localhost/api/stripe-webhook", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: completed(id),
      }),
    );
    expect(res.status).toBe(400);
    expectEnglish((await res.json()).error);
    expect((await getOrder(id))?.status).toBe("pending_payment");
  });

  it("marks a pending order paid on checkout.session.completed", async () => {
    const id = await pendingOrderId();
    const res = await POST(signedRequest(completed(id)));
    expect(res.status).toBe(200);
    expect((await res.json()).received).toBe(true);
    expect((await getOrder(id))?.status).toBe("paid");
  });

  it("is idempotent when the same event is replayed", async () => {
    const id = await pendingOrderId();
    const payload = completed(id);
    const first = await POST(signedRequest(payload));
    expect(first.status).toBe(200);
    const second = await POST(signedRequest(payload));
    expect(second.status).toBe(200);
    expect((await second.json()).received).toBe(true);
    expect((await getOrder(id))?.status).toBe("paid");
    expect(await historyCount(id, "paid")).toBe(1);
  });

  it("ignores an unknown orderId with 200", async () => {
    const res = await POST(signedRequest(completed(UNKNOWN)));
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ received: true, ignored: true });
  });

  it("ignores other event types with 200 and leaves the order unchanged", async () => {
    const id = await pendingOrderId();
    const res = await POST(
      signedRequest(
        event("payment_intent.created", { id: "pi_test_1", object: "payment_intent", metadata: { orderId: id } }),
      ),
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ received: true, ignored: true });
    expect((await getOrder(id))?.status).toBe("pending_payment");
  });
});

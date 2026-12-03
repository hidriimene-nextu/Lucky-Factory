import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.setConfig({ testTimeout: 30000, hookTimeout: 30000 });

const create = vi.hoisted(() => vi.fn());

vi.mock("stripe", () => {
  class FakeStripe {
    checkout = { sessions: { create } };
    constructor(public key?: string, public opts?: unknown) {}
  }
  return { default: FakeStripe, Stripe: FakeStripe };
});

import { closeDb, getDb } from "@lf/db/connection";
import { getOrder } from "@lf/db/orders";
import { POST } from "../../app/api/checkout/route";
import { getStripe } from "../../lib/stripe";
import { body, checkoutRequest, PAPILLONS, TEST_SESSION_SECRET, TOTE_LIN } from "./helpers";

const ORIGIN = "https://shop.example.test";
const URL_ = `${ORIGIN}/api/checkout`;

beforeEach(() => {
  delete process.env.DATABASE_URL;
  process.env.LF_PGLITE_DIR = "memory://";
  process.env.STRIPE_SECRET_KEY = "sk_test_x";
  process.env.SESSION_SECRET = TEST_SESSION_SECRET;
  create.mockReset();
  create.mockResolvedValue({ id: "cs_test_1", url: "https://checkout.stripe.test/cs_test_1" });
});

afterEach(async () => {
  delete process.env.SESSION_SECRET;
  await closeDb();
});

describe("getStripe with key", () => {
  it("returns a cached Stripe client", () => {
    const s = getStripe();
    expect(s).not.toBeNull();
    expect(getStripe()).toBe(s);
  });
});

describe("POST /api/checkout (Stripe)", () => {
  it("creates a payment session with usd line items, metadata and urls", async () => {
    const res = await POST(checkoutRequest(body([{ kind: "product", productId: TOTE_LIN, quantity: 2 }]), URL_));
    expect(res.status).toBe(200);
    const { orderId } = await res.json();
    expect(create).toHaveBeenCalledTimes(1);
    const args = create.mock.calls[0][0];
    expect(args.mode).toBe("payment");
    expect(args.line_items).toEqual([
      {
        price_data: { currency: "usd", unit_amount: 18000, product_data: { name: "Lucky Tote Linen" } },
        quantity: 2,
      },
      // Livraison toujours facturée (15 $ fixe, États-Unis).
      { price_data: { currency: "usd", unit_amount: 1500, product_data: { name: "Shipping" } }, quantity: 1 },
    ]);
    expect(args.metadata).toEqual({ orderId });
    expect(args.customer_email).toBe("client@example.fr");
    expect(args.success_url).toBe(`${ORIGIN}/commande/${orderId}?paiement=ok`);
    expect(args.cancel_url).toBe(`${ORIGIN}/panier`);
  });

  it("adds a Shipping line when shipping is charged", async () => {
    await (await getDb()).query("UPDATE products SET price = 2000 WHERE id = $1::uuid", [PAPILLONS]);
    const res = await POST(checkoutRequest(body([{ kind: "product", productId: PAPILLONS, quantity: 1 }]), URL_));
    expect(res.status).toBe(200);
    const order = await getOrder((await res.json()).orderId);
    expect(order!.shipping).toBeGreaterThan(0);
    const lines = create.mock.calls[0][0].line_items;
    expect(lines).toHaveLength(2);
    expect(lines[0].price_data.unit_amount).toBe(2000);
    expect(lines[1]).toEqual({
      price_data: { currency: "usd", unit_amount: order!.shipping, product_data: { name: "Shipping" } },
      quantity: 1,
    });
  });

  it("saves the Stripe session id on the order", async () => {
    const res = await POST(checkoutRequest(body([{ kind: "product", productId: TOTE_LIN, quantity: 1 }]), URL_));
    const order = await getOrder((await res.json()).orderId);
    expect(order?.stripeSessionId).toBe("cs_test_1");
  });

  it("returns the Stripe session url, not simulated", async () => {
    const res = await POST(checkoutRequest(body([{ kind: "product", productId: TOTE_LIN, quantity: 1 }]), URL_));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.url).toBe("https://checkout.stripe.test/cs_test_1");
    expect(json.simulated).toBe(false);
    expect(typeof json.orderId).toBe("string");
  });
});

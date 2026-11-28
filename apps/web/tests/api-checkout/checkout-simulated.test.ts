import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.setConfig({ testTimeout: 30000, hookTimeout: 30000 });
import { closeDb } from "@lf/db/connection";
import { getOrder } from "@lf/db/orders";
import { POST } from "../../app/api/checkout/route";
import { getStripe } from "../../lib/stripe";
import { body, checkoutRequest, SOLD_OUT, TEST_SESSION_SECRET, TOTE_LIN, UNKNOWN } from "./helpers";

beforeEach(() => {
  delete process.env.DATABASE_URL;
  delete process.env.STRIPE_SECRET_KEY;
  process.env.LF_PGLITE_DIR = "memory://";
  process.env.SESSION_SECRET = TEST_SESSION_SECRET;
});

afterEach(async () => {
  delete process.env.SESSION_SECRET;
  await closeDb();
});

describe("getStripe without key", () => {
  it("returns null when STRIPE_SECRET_KEY is unset or empty", () => {
    expect(getStripe()).toBeNull();
    process.env.STRIPE_SECRET_KEY = "";
    expect(getStripe()).toBeNull();
  });
});

describe("POST /api/checkout (simulated)", () => {
  it("marks the order paid and returns the order url", async () => {
    const res = await POST(checkoutRequest(body([{ kind: "product", productId: TOTE_LIN, quantity: 1 }])));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.simulated).toBe(true);
    expect(typeof json.orderId).toBe("string");
    expect(json.url).toBe(`/commande/${json.orderId}`);
    const order = await getOrder(json.orderId);
    expect(order?.status).toBe("paid");
  });

  it("uses prices from the database, ignoring client-supplied prices", async () => {
    const res = await POST(
      checkoutRequest(body([{ kind: "product", productId: TOTE_LIN, quantity: 2, unitPrice: 1, price: 1 }])),
    );
    expect(res.status).toBe(200);
    const order = await getOrder((await res.json()).orderId);
    expect(order?.items[0].unitPrice).toBe(18000);
    expect(order?.subtotal).toBe(36000);
  });

  it("rejects an invalid body with 400 and an error message", async () => {
    const res = await POST(checkoutRequest({ items: "nope", customer: { email: "pas-un-email" } }));
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(typeof json.error).toBe("string");
    expect(json.error.length).toBeGreaterThan(0);
  });

  it("returns 404 for an unknown product", async () => {
    const res = await POST(checkoutRequest(body([{ kind: "product", productId: UNKNOWN, quantity: 1 }])));
    expect(res.status).toBe(404);
    expect(typeof (await res.json()).error).toBe("string");
  });

  it("returns 409 for an out-of-stock product", async () => {
    const res = await POST(checkoutRequest(body([{ kind: "product", productId: SOLD_OUT, quantity: 1 }])));
    expect(res.status).toBe(409);
    expect(typeof (await res.json()).error).toBe("string");
  });

  it("returns 401 for a guest (no session cookie): checkout requires an account", async () => {
    const res = await POST(
      checkoutRequest(body([{ kind: "product", productId: TOTE_LIN, quantity: 1 }]), undefined, { signedIn: false }),
    );
    expect(res.status).toBe(401);
    expect(typeof (await res.json()).error).toBe("string");
  });
});

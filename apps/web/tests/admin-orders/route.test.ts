import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { closeDb } from "@lf/db/connection";
import { getOrder } from "@lf/db/orders";
import { createSessionToken } from "../../lib/admin-auth";
import { POST } from "../../app/api/admin/orders/[id]/route";

const SECRET = "test-admin-secret";
const DELIVERED = "f0000000-0000-4000-8000-000000000001";
const PAID = "f0000000-0000-4000-8000-000000000002";
const CUSTOM = "f0000000-0000-4000-8000-000000000003";
const UNKNOWN = "f0000000-0000-4000-8000-000000000099";

let cookie = "";

beforeAll(async () => {
  process.env.LF_PGLITE_DIR = "memory://";
  delete process.env.DATABASE_URL;
  process.env.ADMIN_PASSWORD = SECRET;
  cookie = `lf_admin=${await createSessionToken(SECRET)}`;
});
afterAll(async () => {
  await closeDb();
});

const call = (id: string, body: unknown, withCookie = true) =>
  POST(
    new Request(`http://localhost/api/admin/orders/${id}`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(withCookie ? { cookie } : {}),
      },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }) as never,
    { params: Promise.resolve({ id }) },
  );

describe("POST /api/admin/orders/[id]", () => {
  it("returns 401 without a valid admin session", async () => {
    const res = await call(PAID, { status: "in_production" }, false);
    expect(res.status).toBe(401);
    expect((await getOrder(PAID))?.status).toBe("paid");
  }, 30000);

  it("returns 401 with a forged cookie", async () => {
    const res = await POST(
      new Request(`http://localhost/api/admin/orders/${PAID}`, {
        method: "POST",
        headers: { "content-type": "application/json", cookie: "lf_admin=abc.def" },
        body: JSON.stringify({ status: "in_production" }),
      }) as never,
      { params: Promise.resolve({ id: PAID }) },
    );
    expect(res.status).toBe(401);
  });

  it("returns 400 for an invalid body", async () => {
    expect((await call(PAID, { status: "bogus" })).status).toBe(400);
    expect((await call(PAID, {})).status).toBe(400);
    expect((await call(PAID, "not json")).status).toBe(400);
    expect((await getOrder(PAID))?.status).toBe("paid");
  });

  it("returns 404 for an unknown order", async () => {
    const res = await call(UNKNOWN, { status: "in_production" });
    expect(res.status).toBe(404);
    const json = await res.json();
    expect(typeof json.error).toBe("string");
  });

  it("returns 409 for an invalid transition paid -> delivered", async () => {
    const res = await call(PAID, { status: "delivered" });
    expect(res.status).toBe(409);
    const json = await res.json();
    expect(typeof json.error).toBe("string");
    expect((await getOrder(PAID))?.status).toBe("paid");
  });

  it("returns 409 for a transition out of a terminal status", async () => {
    const res = await call(DELIVERED, { status: "cancelled" });
    expect(res.status).toBe(409);
  });

  it("returns 200 {order} for paid -> in_production and persists it", async () => {
    const res = await call(PAID, { status: "in_production" });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.order.id).toBe(PAID);
    expect(json.order.status).toBe("in_production");
    expect((await getOrder(PAID))?.status).toBe("in_production");
  });

  it("returns 200 for custom order awaiting_garment -> garment_received", async () => {
    const res = await call(CUSTOM, { status: "garment_received" });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.order.status).toBe("garment_received");
    expect((await getOrder(CUSTOM))?.status).toBe("garment_received");
  });
});

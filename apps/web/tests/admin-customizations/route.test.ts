import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { closeDb } from "@lf/db/connection";

const PENDING_1 = "e0000000-0000-4000-8000-000000000004";
const PENDING_2 = "e0000000-0000-4000-8000-000000000005";
const APPROVED = "e0000000-0000-4000-8000-000000000002";
const UNKNOWN = "e0000000-0000-4000-8000-0000000000ff";

let cookie = "";

beforeAll(async () => {
  process.env.LF_PGLITE_DIR = "memory://";
  delete process.env.DATABASE_URL;
  process.env.ADMIN_PASSWORD = "test-admin-secret";
  const { ADMIN_COOKIE, createSessionToken } = await import("../../lib/admin-auth");
  cookie = `${ADMIN_COOKIE}=${await createSessionToken(process.env.ADMIN_PASSWORD!)}`;
});
afterAll(async () => {
  await closeDb();
});

async function call(id: string, body: unknown, withCookie = true) {
  const { POST } = await import("../../app/api/admin/customizations/[id]/route");
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (withCookie) headers.cookie = cookie;
  const req = new Request(`http://localhost/api/admin/customizations/${id}`, {
    method: "POST",
    headers,
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
  return POST(req, { params: Promise.resolve({ id }) });
}

describe("POST /api/admin/customizations/[id]", () => {
  it("returns 401 without admin cookie and does not modify the request", async () => {
    const res = await call(PENDING_1, { decision: "approve" }, false);
    expect(res.status).toBe(401);
    const json = await res.json();
    expect(json.error).toBeTruthy();
    const { getCustomizationRequest } = await import("@lf/db/customizations");
    const c = await getCustomizationRequest(PENDING_1);
    expect(c?.status).toBe("pending_review");
  }, 30000);

  it("returns 401 with an invalid cookie", async () => {
    const { POST } = await import("../../app/api/admin/customizations/[id]/route");
    const req = new Request(`http://localhost/api/admin/customizations/${PENDING_1}`, {
      method: "POST",
      headers: { "content-type": "application/json", cookie: "lf_admin=forged.token" },
      body: JSON.stringify({ decision: "approve" }),
    });
    const res = await POST(req, { params: Promise.resolve({ id: PENDING_1 }) });
    expect(res.status).toBe(401);
  }, 30000);

  it("returns 400 on invalid body", async () => {
    expect((await call(PENDING_1, { decision: "maybe" })).status).toBe(400);
    expect((await call(PENDING_1, {})).status).toBe(400);
    expect((await call(PENDING_1, "not json{")).status).toBe(400);
    expect((await call(PENDING_1, { decision: "approve", note: 42 })).status).toBe(400);
  }, 30000);

  it("approves a pending request: 200 and DB updated", async () => {
    const res = await call(PENDING_1, { decision: "approve" });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.customization.id).toBe(PENDING_1);
    expect(json.customization.status).toBe("approved");
    const { getCustomizationRequest } = await import("@lf/db/customizations");
    const c = await getCustomizationRequest(PENDING_1);
    expect(c?.status).toBe("approved");
  }, 30000);

  it("rejects with a note", async () => {
    const res = await call(PENDING_2, { decision: "reject", note: "Tissu trop fragile" });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.customization.status).toBe("rejected");
    const { getCustomizationRequest } = await import("@lf/db/customizations");
    const c = await getCustomizationRequest(PENDING_2);
    expect(c?.status).toBe("rejected");
    expect(c?.reviewNote).toBe("Tissu trop fragile");
  }, 30000);

  it("returns 409 when reviewing an already reviewed request", async () => {
    expect((await call(PENDING_1, { decision: "reject" })).status).toBe(409);
    expect((await call(APPROVED, { decision: "approve" })).status).toBe(409);
  }, 30000);

  it("returns 404 for unknown id", async () => {
    const res = await call(UNKNOWN, { decision: "approve" });
    expect(res.status).toBe(404);
    expect((await res.json()).error).toBeTruthy();
  }, 30000);
});

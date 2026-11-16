import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { NextRequest } from "next/server";
import { proxy, config } from "../../proxy";
import { createSessionToken } from "../../lib/admin-auth";

const SECRET = "test-admin-secret";

const req = (path: string, cookie?: string) =>
  new NextRequest(`http://localhost${path}`, {
    headers: cookie ? { cookie } : {},
  });

const validCookie = async () => `lf_admin=${await createSessionToken(SECRET)}`;

beforeEach(() => {
  process.env.ADMIN_PASSWORD = SECRET;
});
afterEach(() => {
  delete process.env.ADMIN_PASSWORD;
});

describe("admin proxy", () => {
  it("matcher covers /admin and /api/admin", () => {
    const m = ([] as string[]).concat(config.matcher as string | string[]);
    expect(m).toContain("/admin/:path*");
    expect(m).toContain("/api/admin/:path*");
  });

  it("redirects /admin/* without cookie to /admin/login?next=", async () => {
    const res = await proxy(req("/admin/commandes"));
    expect(res.status).toBe(307);
    const loc = new URL(res.headers.get("location")!);
    expect(loc.pathname).toBe("/admin/login");
    expect(loc.searchParams.get("next")).toBe("/admin/commandes");
  });

  it("lets /admin/* through with a valid cookie", async () => {
    const res = await proxy(req("/admin/commandes", await validCookie()));
    expect(res?.status ?? 200).not.toBe(307);
    expect(res?.headers.get("location") ?? null).toBeNull();
  });

  it("redirects with a cookie signed by another secret", async () => {
    const cookie = `lf_admin=${await createSessionToken("other-secret")}`;
    const res = await proxy(req("/admin/commandes", cookie));
    expect(res.status).toBe(307);
  });

  it("lets /admin/login through without cookie", async () => {
    const res = await proxy(req("/admin/login"));
    expect(res?.status ?? 200).not.toBe(307);
    expect(res?.headers.get("location") ?? null).toBeNull();
  });

  it("returns 401 JSON for /api/admin/orders without cookie", async () => {
    const res = await proxy(req("/api/admin/orders"));
    expect(res.status).toBe(401);
    expect(res.headers.get("content-type") ?? "").toMatch(/application\/json/);
    const body = await res.json();
    expect(body).toBeTypeOf("object");
  });

  it("lets /api/admin/login through without cookie", async () => {
    const res = await proxy(req("/api/admin/login"));
    expect(res?.status ?? 200).not.toBe(401);
  });
});

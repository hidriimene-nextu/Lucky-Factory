import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { POST, DELETE } from "../../app/api/admin/login/route";
import { verifySessionToken } from "../../lib/admin-auth";

const SECRET = "test-admin-secret";

const post = (body: unknown) =>
  POST(
    new Request("http://localhost/api/admin/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }) as never,
  );

beforeEach(() => {
  process.env.ADMIN_PASSWORD = SECRET;
});
afterEach(() => {
  delete process.env.ADMIN_PASSWORD;
});

describe("POST /api/admin/login", () => {
  it("returns 200 {ok:true} and sets the session cookie", async () => {
    const res = await post({ password: SECRET });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    const cookie = res.headers.get("set-cookie") ?? "";
    const m = cookie.match(/lf_admin=([^;]+)/);
    expect(m).not.toBeNull();
    expect(await verifySessionToken(decodeURIComponent(m![1]), SECRET)).toBe(true);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
    expect(cookie).toMatch(/Path=\//i);
    expect(cookie).toMatch(/Max-Age=28800/i);
  });

  it("returns 401 {error} for a wrong password", async () => {
    const res = await post({ password: "nope" });
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.error).toBeTruthy();
    expect(res.headers.get("set-cookie") ?? "").not.toMatch(/lf_admin=[^;]+/);
  });

  it("returns 503 {error} when ADMIN_PASSWORD is unset", async () => {
    delete process.env.ADMIN_PASSWORD;
    const res = await post({ password: SECRET });
    expect(res.status).toBe(503);
    const body = await res.json();
    expect(body.error).toBeTruthy();
  });
});

describe("DELETE /api/admin/login", () => {
  it("clears the cookie and returns 200", async () => {
    const res = await DELETE(
      new Request("http://localhost/api/admin/login", { method: "DELETE" }) as never,
    );
    expect(res.status).toBe(200);
    const cookie = res.headers.get("set-cookie") ?? "";
    expect(cookie).toMatch(/lf_admin=/);
    expect(cookie).toMatch(/Max-Age=0/i);
  });
});

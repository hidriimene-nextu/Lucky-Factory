import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { closeDb } from "@lf/db/connection";
import { SESSION_COOKIE } from "../../lib/auth";

const SECRET = "test-session-secret";

beforeAll(() => {
  process.env.LF_PGLITE_DIR = "memory://";
  delete process.env.DATABASE_URL;
});
beforeEach(() => {
  process.env.SESSION_SECRET = SECRET;
});
afterEach(() => {
  delete process.env.SESSION_SECRET;
});
afterAll(async () => {
  await closeDb();
});

function cookieValue(res: Response): string | undefined {
  const raw = res.headers.get("set-cookie") ?? "";
  const match = new RegExp(`${SESSION_COOKIE}=([^;]*)`).exec(raw);
  return match?.[1];
}

describe("POST /api/auth/signup", () => {
  it("creates an account and sets the session cookie", async () => {
    const { POST } = await import("../../app/api/auth/signup/route");
    const req = new Request("http://localhost/api/auth/signup", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "New User", email: "new.user@example.com", password: "Lucky-Bag-2026x" }),
    });
    const res = await POST(req);
    expect(res.status).toBe(200);
    const body = (await res.json()) as { ok: boolean; user: { email: string; name: string } };
    expect(body.ok).toBe(true);
    expect(body.user.email).toBe("new.user@example.com");
    const cookie = cookieValue(res);
    expect(cookie).toBeTruthy();
    expect(cookie).not.toBe("");
  });

  it("rejects a duplicate e-mail with 409", async () => {
    const { POST } = await import("../../app/api/auth/signup/route");
    const body = JSON.stringify({ name: "Dup", email: "dup.signup@example.com", password: "Lucky-Bag-2026x" });
    await POST(new Request("http://localhost/api/auth/signup", { method: "POST", headers: { "content-type": "application/json" }, body }));
    const res = await POST(new Request("http://localhost/api/auth/signup", { method: "POST", headers: { "content-type": "application/json" }, body }));
    expect(res.status).toBe(409);
  });

  it("rejects a short password with 400", async () => {
    const { POST } = await import("../../app/api/auth/signup/route");
    const res = await POST(
      new Request("http://localhost/api/auth/signup", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: "Short", email: "short@example.com", password: "short" }),
      }),
    );
    expect(res.status).toBe(400);
  });

  it("503s when no session secret is configured", async () => {
    delete process.env.SESSION_SECRET;
    const { POST } = await import("../../app/api/auth/signup/route");
    const res = await POST(
      new Request("http://localhost/api/auth/signup", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: "No Secret", email: "no.secret@example.com", password: "Lucky-Bag-2026x" }),
      }),
    );
    expect(res.status).toBe(503);
  });
});

describe("POST /api/auth/login", () => {
  it("logs in with the right password and sets the session cookie", async () => {
    const { POST: signup } = await import("../../app/api/auth/signup/route");
    await signup(
      new Request("http://localhost/api/auth/signup", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: "Login Flow", email: "login.flow@example.com", password: "Lucky-Bag-2026x" }),
      }),
    );
    const { POST: login } = await import("../../app/api/auth/login/route");
    const res = await login(
      new Request("http://localhost/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: "login.flow@example.com", password: "Lucky-Bag-2026x" }),
      }),
    );
    expect(res.status).toBe(200);
    expect(cookieValue(res)).toBeTruthy();
  });

  it("401s for a wrong password", async () => {
    const { POST: login } = await import("../../app/api/auth/login/route");
    const res = await login(
      new Request("http://localhost/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: "login.flow@example.com", password: "wrong-password" }),
      }),
    );
    expect(res.status).toBe(401);
  });

  it("401s for an unknown e-mail", async () => {
    const { POST: login } = await import("../../app/api/auth/login/route");
    const res = await login(
      new Request("http://localhost/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: "nobody-at-all@example.com", password: "whatever1" }),
      }),
    );
    expect(res.status).toBe(401);
  });
});

describe("POST /api/auth/logout", () => {
  it("clears the session cookie", async () => {
    const { POST } = await import("../../app/api/auth/logout/route");
    const res = await POST(new Request("http://localhost/api/auth/logout", { method: "POST" }));
    expect(res.status).toBe(200);
    const raw = res.headers.get("set-cookie") ?? "";
    expect(raw).toContain(`${SESSION_COOKIE}=`);
    expect(raw).toMatch(/max-age=0/i);
  });
});

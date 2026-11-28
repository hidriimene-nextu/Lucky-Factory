/**
 * Sécurité des comptes : mots de passe robustes, limitation des tentatives,
 * révocation des sessions, secret obligatoire en production, redirections
 * sûres et protection CSRF des API.
 */
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { closeDb } from "@lf/db/connection";
import { passwordProblem } from "@lf/core/password";
import { SESSION_COOKIE, getSessionUserId, sessionSecret } from "../../lib/auth";
import { safeNext } from "../../lib/safe-next";
import { proxy } from "../../proxy";

const SECRET = "test-session-secret";
const STRONG = "Lucky-Bag-2026x";

beforeAll(() => {
  process.env.LF_PGLITE_DIR = "memory://";
  delete process.env.DATABASE_URL;
});
beforeEach(() => {
  process.env.SESSION_SECRET = SECRET;
});
afterEach(() => {
  delete process.env.SESSION_SECRET;
  vi.unstubAllEnvs();
});
afterAll(async () => {
  await closeDb();
});

const json = (url: string, body: unknown, headers: Record<string, string> = {}) =>
  new Request(`http://localhost${url}`, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });

function cookieOf(res: Response): string {
  const m = new RegExp(`${SESSION_COOKIE}=([^;]*)`).exec(res.headers.get("set-cookie") ?? "");
  return m?.[1] ?? "";
}
const withCookie = (token: string, url = "http://localhost/api/account") =>
  new Request(url, { headers: { cookie: `${SESSION_COOKIE}=${token}` } });

async function signup(email: string, ip = "10.0.0.1"): Promise<string> {
  const { POST } = await import("../../app/api/auth/signup/route");
  const res = await POST(json("/api/auth/signup", { name: "Sec", email, password: STRONG }, { "x-forwarded-for": ip }));
  expect(res.status).toBe(200);
  return cookieOf(res);
}

describe("password policy", () => {
  it("accepts a strong password", () => {
    expect(passwordProblem(STRONG, "someone@example.com")).toBeNull();
  });
  it.each([
    ["short1", /at least 10/],
    ["onlyletterslong", /letter and one number/],
    ["12345678901", /letter and one number/],
    ["password1234", /too common/],
    ["camille2026bag", /e-mail/],
  ])("rejects %s", (pw, why) => {
    expect(passwordProblem(pw, "camille@example.com")).toMatch(why);
  });
  it("signup refuses a weak password with 400", async () => {
    const { POST } = await import("../../app/api/auth/signup/route");
    const res = await POST(json("/api/auth/signup", { name: "W", email: "weak@example.com", password: "password1234" }));
    expect(res.status).toBe(400);
  });
});

describe("brute-force protection", () => {
  it("locks an e-mail after 5 failed logins, even with the right password", async () => {
    await signup("brute@example.com", "10.0.0.2");
    const { POST } = await import("../../app/api/auth/login/route");
    for (let i = 0; i < 5; i++) {
      const r = await POST(json("/api/auth/login", { email: "brute@example.com", password: "Wrong-pass-1" }, { "x-forwarded-for": `10.1.0.${i}` }));
      expect(r.status).toBe(401);
    }
    const locked = await POST(json("/api/auth/login", { email: "brute@example.com", password: STRONG }, { "x-forwarded-for": "10.2.0.1" }));
    expect(locked.status).toBe(429);
  });

  it("does not reveal whether an e-mail exists", async () => {
    const { POST } = await import("../../app/api/auth/login/route");
    const res = await POST(json("/api/auth/login", { email: "nobody@example.com", password: "Whatever-123" }, { "x-forwarded-for": "10.3.0.1" }));
    expect(res.status).toBe(401);
    expect(((await res.json()) as { error: string }).error).toBe("Incorrect e-mail or password.");
  });
});

describe("session revocation", () => {
  it("changing the password signs out other sessions but keeps the current one", async () => {
    const first = await signup("revoke@example.com", "10.0.0.3");
    const { POST: login } = await import("../../app/api/auth/login/route");
    const second = cookieOf(await login(json("/api/auth/login", { email: "revoke@example.com", password: STRONG }, { "x-forwarded-for": "10.0.0.4" })));
    expect(await getSessionUserId(withCookie(second))).not.toBeNull();

    const { POST: change } = await import("../../app/api/account/password/route");
    const res = await change(
      new Request("http://localhost/api/account/password", {
        method: "POST",
        headers: { "content-type": "application/json", cookie: `${SESSION_COOKIE}=${first}` },
        body: JSON.stringify({ currentPassword: STRONG, newPassword: "Brand-New-Bag-77" }),
      }),
    );
    expect(res.status).toBe(200);
    expect(await getSessionUserId(withCookie(second))).toBeNull(); // autre appareil déconnecté
    expect(await getSessionUserId(withCookie(first))).toBeNull(); // ancien jeton périmé…
    expect(await getSessionUserId(withCookie(cookieOf(res)))).not.toBeNull(); // …remplacé par le nouveau cookie
  });

  it("'sign out everywhere' invalidates every session", async () => {
    const token = await signup("everywhere@example.com", "10.0.0.5");
    const { POST } = await import("../../app/api/auth/logout/route");
    await POST(new Request("http://localhost/api/auth/logout?everywhere=1", { method: "POST", headers: { cookie: `${SESSION_COOKIE}=${token}` } }));
    expect(await getSessionUserId(withCookie(token))).toBeNull();
  });
});

describe("production secret", () => {
  it("disables accounts in production when SESSION_SECRET is missing or too short", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.spyOn(console, "error").mockImplementation(() => {});
    process.env.SESSION_SECRET = "too-short";
    expect(sessionSecret()).toBeUndefined();
    process.env.SESSION_SECRET = "x".repeat(40);
    expect(sessionSecret()).toBe("x".repeat(40));
  });
});

describe("safe redirects", () => {
  it.each(["//evil.com", "/\\evil.com", "https://evil.com", "javascript:alert(1)", ""])("rejects %s", (raw) => {
    expect(safeNext(raw)).toBe("/profil");
  });
  it("keeps internal paths", () => {
    expect(safeNext("/personnaliser")).toBe("/personnaliser");
  });
});

describe("CSRF protection", () => {
  const apiPost = (origin?: string) =>
    new NextRequest("http://localhost:3000/api/auth/login", {
      method: "POST",
      headers: { host: "localhost:3000", ...(origin ? { origin } : {}) },
    });
  it("refuses a cross-site POST to the API", async () => {
    expect((await proxy(apiPost("https://evil.example"))).status).toBe(403);
  });
  it("lets a same-origin POST through", async () => {
    expect((await proxy(apiPost("http://localhost:3000"))).status).toBe(200);
  });
  it("does not block the signed Stripe webhook", async () => {
    const req = new NextRequest("http://localhost:3000/api/stripe-webhook", {
      method: "POST",
      headers: { host: "localhost:3000", origin: "https://stripe.com" },
    });
    expect((await proxy(req)).status).toBe(200);
  });
});

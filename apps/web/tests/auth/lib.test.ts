import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { SESSION_COOKIE, createSessionToken, verifySessionToken, getSessionUserId } from "../../lib/auth";

const SECRET = "test-session-secret";
const USER_ID = "a0000000-0000-4000-8000-000000000002";

beforeEach(() => {
  process.env.SESSION_SECRET = SECRET;
  delete process.env.ADMIN_PASSWORD;
});
afterEach(() => {
  vi.useRealTimers();
  delete process.env.SESSION_SECRET;
});

describe("session token", () => {
  it("exposes the cookie name", () => {
    expect(SESSION_COOKIE).toBe("lf_session");
  });

  it("round-trips the user id", async () => {
    const token = await createSessionToken(USER_ID, SECRET);
    expect(await verifySessionToken(token, SECRET)).toBe(USER_ID);
  });

  it("rejects a missing token", async () => {
    expect(await verifySessionToken(undefined, SECRET)).toBeNull();
  });

  it("rejects a tampered token", async () => {
    const token = await createSessionToken(USER_ID, SECRET);
    const last = token.slice(-1);
    const tampered = token.slice(0, -1) + (last === "A" ? "B" : "A");
    expect(await verifySessionToken(tampered, SECRET)).toBeNull();
  });

  it("rejects an expired token", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
    const token = await createSessionToken(USER_ID, SECRET, 60);
    vi.setSystemTime(new Date("2026-01-01T00:02:00Z"));
    expect(await verifySessionToken(token, SECRET)).toBeNull();
  });

  it("rejects a token signed with another secret", async () => {
    const token = await createSessionToken(USER_ID, "other-secret");
    expect(await verifySessionToken(token, SECRET)).toBeNull();
  });

  it("getSessionUserId reads the cookie off a Request", async () => {
    const token = await createSessionToken(USER_ID, SECRET);
    const req = new Request("http://localhost/api/checkout", {
      headers: { cookie: `${SESSION_COOKIE}=${token}` },
    });
    expect(await getSessionUserId(req)).toBe(USER_ID);
  });

  it("getSessionUserId is null without a cookie", async () => {
    const req = new Request("http://localhost/api/checkout");
    expect(await getSessionUserId(req)).toBeNull();
  });

  it("getSessionUserId is null when no secret is configured", async () => {
    const token = await createSessionToken(USER_ID, SECRET);
    delete process.env.SESSION_SECRET;
    const req = new Request("http://localhost/api/checkout", {
      headers: { cookie: `${SESSION_COOKIE}=${token}` },
    });
    expect(await getSessionUserId(req)).toBeNull();
  });

  it("falls back to ADMIN_PASSWORD as the secret when SESSION_SECRET is unset (dev only)", async () => {
    delete process.env.SESSION_SECRET;
    process.env.ADMIN_PASSWORD = "admin-secret-fallback";
    const token = await createSessionToken(USER_ID, "admin-secret-fallback");
    const req = new Request("http://localhost/api/checkout", {
      headers: { cookie: `${SESSION_COOKIE}=${token}` },
    });
    expect(await getSessionUserId(req)).toBe(USER_ID);
    delete process.env.ADMIN_PASSWORD;
  });
});

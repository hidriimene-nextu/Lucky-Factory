import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import {
  ADMIN_COOKIE,
  createSessionToken,
  verifySessionToken,
  isAdminRequest,
  checkPassword,
} from "../../lib/admin-auth";

const SECRET = "test-admin-secret";

beforeEach(() => {
  process.env.ADMIN_PASSWORD = SECRET;
});
afterEach(() => {
  vi.useRealTimers();
  delete process.env.ADMIN_PASSWORD;
});

describe("admin-auth lib", () => {
  it("exposes the cookie name", () => {
    expect(ADMIN_COOKIE).toBe("lf_admin");
  });

  it("round-trips a token", async () => {
    const token = await createSessionToken(SECRET);
    expect(typeof token).toBe("string");
    expect(await verifySessionToken(token, SECRET)).toBe(true);
  });

  it("rejects a missing token", async () => {
    expect(await verifySessionToken(undefined, SECRET)).toBe(false);
  });

  it("rejects a tampered token", async () => {
    const token = await createSessionToken(SECRET);
    const last = token.slice(-1);
    const tampered = token.slice(0, -1) + (last === "A" ? "B" : "A");
    expect(await verifySessionToken(tampered, SECRET)).toBe(false);
  });

  it("rejects an expired token", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
    const token = await createSessionToken(SECRET, 60);
    vi.setSystemTime(new Date("2026-01-01T00:02:00Z"));
    expect(await verifySessionToken(token, SECRET)).toBe(false);
  });

  it("rejects a token signed with another secret", async () => {
    const token = await createSessionToken("other-secret");
    expect(await verifySessionToken(token, SECRET)).toBe(false);
  });

  it("isAdminRequest accepts a request with a valid cookie", async () => {
    const token = await createSessionToken(SECRET);
    const req = new Request("http://localhost/admin", {
      headers: { cookie: `${ADMIN_COOKIE}=${token}` },
    });
    expect(await isAdminRequest(req)).toBe(true);
  });

  it("isAdminRequest is false when ADMIN_PASSWORD is unset", async () => {
    const token = await createSessionToken(SECRET);
    delete process.env.ADMIN_PASSWORD;
    const req = new Request("http://localhost/admin", {
      headers: { cookie: `${ADMIN_COOKIE}=${token}` },
    });
    expect(await isAdminRequest(req)).toBe(false);
  });

  it("checkPassword is false when ADMIN_PASSWORD is unset", () => {
    delete process.env.ADMIN_PASSWORD;
    expect(checkPassword("")).toBe(false);
    expect(checkPassword("anything")).toBe(false);
  });

  it("checkPassword is false for a wrong password", () => {
    expect(checkPassword("wrong")).toBe(false);
  });

  it("checkPassword is true for the right password", () => {
    expect(checkPassword(SECRET)).toBe(true);
  });
});

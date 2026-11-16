import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

async function getRobots(): Promise<{ rules: unknown; sitemap?: unknown }> {
  vi.resetModules();
  const mod = await import("../../app/robots");
  return (await mod.default()) as { rules: unknown; sitemap?: unknown };
}

beforeEach(() => {
  delete process.env.NEXT_PUBLIC_SITE_URL;
});
afterEach(() => {
  delete process.env.NEXT_PUBLIC_SITE_URL;
});

describe("app/robots.ts", () => {
  it("allows / and disallows /admin and /api for all user agents", async () => {
    const { rules } = await getRobots();
    const list = Array.isArray(rules) ? rules : [rules];
    expect(list).toContainEqual({ userAgent: "*", allow: "/", disallow: ["/admin", "/api"] });
  });

  it("points sitemap at ${base}/sitemap.xml", async () => {
    expect((await getRobots()).sitemap).toBe("http://localhost:3000/sitemap.xml");
    process.env.NEXT_PUBLIC_SITE_URL = "https://lucky.example";
    expect((await getRobots()).sitemap).toBe("https://lucky.example/sitemap.xml");
  });
});

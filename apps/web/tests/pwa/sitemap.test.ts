import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { closeDb } from "@lf/db/connection";
import { listProducts } from "@lf/db/catalog";

const STATIC = ["/", "/boutique", "/personnaliser", "/notre-histoire", "/engagements", "/cgv", "/mentions-legales"];

async function urls(): Promise<string[]> {
  vi.resetModules();
  const mod = await import("../../app/sitemap");
  const entries = (await mod.default()) as Array<{ url: string }>;
  return entries.map((e) => e.url);
}

const norm = (u: string): string => u.replace(/\/+$/, "") || u;

beforeEach(() => {
  process.env.LF_PGLITE_DIR = "memory://";
  delete process.env.DATABASE_URL;
  delete process.env.NEXT_PUBLIC_SITE_URL;
});

afterEach(async () => {
  delete process.env.NEXT_PUBLIC_SITE_URL;
  await closeDb();
});

describe("app/sitemap.ts", () => {
  it("includes all static pages as absolute URLs on the default base", async () => {
    const got = (await urls()).map(norm);
    for (const path of STATIC) {
      expect(got).toContain(norm(`http://localhost:3000${path}`));
    }
  });

  it("includes one /boutique/<slug> URL per product (5, the ones with a complete photoshoot)", async () => {
    const products = await listProducts();
    expect(products).toHaveLength(5);
    const got = await urls();
    const productUrls = got.filter((u) => /\/boutique\/[^/]+\/?$/.test(u));
    expect(productUrls).toHaveLength(5);
    for (const p of products) {
      expect(got.map(norm)).toContain(`http://localhost:3000/boutique/${p.slug}`);
    }
  });

  it("uses NEXT_PUBLIC_SITE_URL as base when set", async () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://lucky.example";
    const got = await urls();
    expect(got.length).toBeGreaterThan(0);
    for (const u of got) expect(u.startsWith("https://lucky.example")).toBe(true);
    expect(got.map(norm)).toContain("https://lucky.example/boutique");
  });

  it("never lists /admin or /api URLs", async () => {
    const got = await urls();
    expect(got.length).toBeGreaterThan(0);
    for (const u of got) {
      const path = new URL(u).pathname;
      expect(path.startsWith("/admin")).toBe(false);
      expect(path.startsWith("/api")).toBe(false);
    }
  });
});

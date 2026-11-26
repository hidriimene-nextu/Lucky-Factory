/**
 * Product detail page — redesign to match mockup screen 03 ("PRODUCT PAGE").
 *
 * All copy is English; prices are formatted en-IE euros (e.g. "€229.00").
 * These tests describe the NEW layout (thumbnail column, large zoomable main
 * image, italic bold title, description, trust badges) and are expected to
 * fail (red) until apps/web/app/boutique/[slug]/page.tsx and
 * apps/web/components/product/* are rebuilt.
 */
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";

vi.mock("next/navigation", () => ({
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => "/boutique",
  useSearchParams: () => new URLSearchParams(),
}));

process.env.LF_PGLITE_DIR = "memory://";

import { closeDb } from "@lf/db/connection";
import { getProductBySlug } from "@lf/db/catalog";
import { formatPrice } from "@lf/ui/product/format";
import { getImage } from "../../lib/images";

// Both among the products with a complete photoshoot (the only ones the
// storefront shows — see PRODUCTS_WITH_COMPLETE_PHOTOS in @lf/db/catalog).
const AVAILABLE = "lucky-denim-rock"; // stock 1
const SOLD_OUT = "lucky-denim-indigo"; // stock 0

const norm = (s: string | null | undefined): string => (s ?? "").replace(/\s+/g, " ").trim();
const bodyText = () => norm(document.body.textContent);

async function loadPage() {
  return import("../../app/boutique/[slug]/page");
}

async function renderPage(slug: string) {
  const mod = await loadPage();
  const ui = await mod.default({ params: Promise.resolve({ slug }) });
  return render(ui);
}

async function product(slug: string) {
  const p = await getProductBySlug(slug);
  if (!p) throw new Error(`seed product missing: ${slug}`);
  return p;
}

beforeAll(() => {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    configurable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }),
  });
  class IO {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
    root = null;
    rootMargin = "";
    thresholds = [];
  }
  (globalThis as unknown as { IntersectionObserver: unknown }).IntersectionObserver = IO;
});

afterEach(() => {
  cleanup();
  localStorage.clear();
});

afterAll(async () => {
  await closeDb();
});

describe("product detail page — all copy in English", () => {
  it("shows the product name in an italic, bold h1", async () => {
    const p = await product(AVAILABLE);
    await renderPage(AVAILABLE);
    const h1 = screen.getByRole("heading", { level: 1 });
    expect(norm(h1.textContent)).toContain(p.name);
    // Mockup: "Italic bold product title".
    expect(h1.className).toMatch(/italic/);
    expect(h1.className).toMatch(/font-(bold|semibold|black|extrabold)/);
  });

  it("shows the price formatted en-IE in euros (e.g. €229.00)", async () => {
    const p = await product(AVAILABLE);
    await renderPage(AVAILABLE);
    const formatted = formatPrice(p.price);
    expect(formatted).toMatch(/^€\d{1,3}(,\d{3})*\.\d{2}$/);
    expect(bodyText()).toContain(formatted);
  });

  it("shows the product description (English copy)", async () => {
    const p = await product(AVAILABLE);
    await renderPage(AVAILABLE);
    expect(bodyText()).toContain(norm(p.description));
  });

  it("has no French copy such as 'Ajouter au panier' or 'Épuisé'", async () => {
    await renderPage(AVAILABLE);
    expect(bodyText()).not.toMatch(/Ajouter au panier|Épuisé|Pièce unique|Voir le panier/);
  });

  it("renders a left column of thumbnails, one per image key", async () => {
    const p = await product(AVAILABLE);
    expect(p.imageKeys.length).toBeGreaterThan(1);
    const { container } = await renderPage(AVAILABLE);
    const thumbList = screen.getByRole("list", { name: /thumbnail/i });
    const thumbButtons = thumbList.querySelectorAll("button, a");
    expect(thumbButtons.length).toBe(p.imageKeys.length);
    for (const key of p.imageKeys) {
      const src = getImage(key).src;
      const img = Array.from(container.querySelectorAll("img")).find((i) =>
        (i.getAttribute("src") ?? "").includes(src),
      );
      expect(img, `thumbnail for ${key}`).toBeDefined();
    }
  });

  it("renders a large main image plus a zoom button", async () => {
    const p = await product(AVAILABLE);
    const { container } = await renderPage(AVAILABLE);
    const mainImage = screen.getByRole("img", { name: new RegExp(p.name) });
    expect(mainImage).toBeDefined();
    const zoomBtn = screen.getByRole("button", { name: /zoom/i });
    expect(zoomBtn).toBeDefined();
    expect(container.contains(zoomBtn)).toBe(true);
  });

  it("renders the trust badges row: Made in France, Upcycled, Premium", async () => {
    await renderPage(AVAILABLE);
    const text = bodyText();
    expect(text).toContain("Made in France");
    expect(text).toContain("Upcycled");
    expect(text).toContain("Premium");
    // In the order shown on the mockup.
    const idx = ["Made in France", "Upcycled", "Premium"].map((l) => text.indexOf(l));
    expect(idx.every((i) => i >= 0)).toBe(true);
    expect([...idx].sort((a, b) => a - b)).toEqual(idx);
  });

  it("disables add-to-cart and shows 'Sold out' when stock is 0, without French 'Épuisé'", async () => {
    await renderPage(SOLD_OUT);
    const btn = screen.getByRole("button", { name: /sold out/i }) as HTMLButtonElement;
    expect(btn.disabled).toBe(true);
    expect(screen.queryByRole("button", { name: /add to cart/i })).toBeNull();
    expect(bodyText()).not.toContain("Épuisé");
  });

  it("calls notFound() for an unknown slug", async () => {
    const mod = await loadPage();
    await expect(
      mod.default({ params: Promise.resolve({ slug: "no-such-bag" }) }),
    ).rejects.toThrow("NEXT_NOT_FOUND");
    const nav = await import("next/navigation");
    expect(nav.notFound).toHaveBeenCalled();
  });

  it("generateMetadata uses the English product name as title", async () => {
    const p = await product(AVAILABLE);
    const mod = await loadPage();
    const meta = await mod.generateMetadata({ params: Promise.resolve({ slug: AVAILABLE }) });
    expect(meta.title).toBe(p.name);
  });
});

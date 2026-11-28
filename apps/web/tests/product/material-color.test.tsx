/**
 * Product detail page — no "Material"/"Color" variant switcher.
 *
 * Every bag Lucky Factory sells is a one-of-a-kind piece: there is no other
 * product that is "the same bag in another color/material", so the product
 * page must not offer a Material-pill or Color-swatch row that links to
 * "sibling" products. Color stays available only as a filter on the
 * marketplace listing (/boutique), not as a choice on an individual fiche.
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

// Among the products with a complete photoshoot (the only ones the
// storefront shows — see PRODUCTS_WITH_COMPLETE_PHOTOS in @lf/db/catalog).
const CURRENT = "lucky-denim-indigo";

async function loadPage() {
  return import("../../app/boutique/[slug]/page");
}

async function renderPage(slug: string) {
  const mod = await loadPage();
  const ui = await mod.default({ params: Promise.resolve({ slug }) });
  return render(ui);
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

describe("product detail page — no variant switcher", () => {
  it("has no 'Material' group", async () => {
    await renderPage(CURRENT);
    expect(screen.queryByRole("group", { name: /^material$/i })).toBeNull();
  });

  it("has no 'Color' group or swatches", async () => {
    await renderPage(CURRENT);
    expect(screen.queryByRole("group", { name: /^color/i })).toBeNull();
    expect(document.body.textContent).not.toMatch(/Color\s*–/);
  });

  it("has no link to another product's fiche (no sibling switcher at all)", async () => {
    const { container } = await renderPage(CURRENT);
    // The "You may also like" section legitimately links to other bags; the
    // rule is about a colour/variant switcher in the product's own block.
    const related = container.querySelector('section[aria-labelledby="related-title"]');
    const otherProductLinks = Array.from(container.querySelectorAll<HTMLAnchorElement>("a[href]")).filter(
      (a) =>
        (a.getAttribute("href") ?? "").startsWith("/boutique/") &&
        a.getAttribute("href") !== "/boutique" &&
        !related?.contains(a),
    );
    expect(otherProductLinks).toHaveLength(0);
  });
});

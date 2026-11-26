/**
 * Product detail page — "Add to cart →" button and heart (favorite) toggle.
 *
 * Mockup (screen 03): a primary "Add to cart" button next to a circular
 * heart button. Expected to fail (red) until the redesigned page/components
 * exist.
 */
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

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
import { CART_STORAGE_KEY } from "@lf/ui/cart/use-cart";

// In stock and among the products with a complete photoshoot (the only ones
// the storefront shows — see PRODUCTS_WITH_COMPLETE_PHOTOS in @lf/db/catalog).
// ProductActions doesn't cap cart quantity against `stock` (a demo-only
// client cart, no live inventory check), so any in-stock product works here.
const AVAILABLE = "lucky-denim-rock";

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

describe("Add to cart", () => {
  it("shows an 'Add to cart' button (English copy, not 'Ajouter au panier')", async () => {
    await renderPage(AVAILABLE);
    expect(screen.getByRole("button", { name: /add to cart/i })).toBeDefined();
    expect(screen.queryByRole("button", { name: /ajouter au panier/i })).toBeNull();
  });

  it("writes a product:<id> line into lf-cart on click, via the useCart hook", async () => {
    const p = await getProductBySlug(AVAILABLE);
    if (!p) throw new Error("seed product missing");
    await renderPage(AVAILABLE);
    fireEvent.click(screen.getByRole("button", { name: /add to cart/i }));
    await waitFor(() => {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      expect(raw).not.toBeNull();
      const cart = JSON.parse(raw!) as { items: Array<{ key: string; quantity: number }> };
      const line = cart.items.find((i) => i.key === `product:${p.id}`);
      expect(line).toBeDefined();
      expect(line!.quantity).toBe(1);
    });
  });

  it("clicking twice keeps the quantity at 1 (one-of-a-kind piece)", async () => {
    // Every product the storefront shows now is a one-of-a-kind piece
    // (is_unique=true), and the cart caps isUnique items at quantity 1
    // (see capQty in @lf/core/cart) — clicking again can't add a second one.
    const p = await getProductBySlug(AVAILABLE);
    if (!p) throw new Error("seed product missing");
    expect(p.isUnique).toBe(true);
    await renderPage(AVAILABLE);
    const btn = () => screen.getByRole("button", { name: /add to cart/i });
    fireEvent.click(btn());
    await waitFor(() => expect(localStorage.getItem(CART_STORAGE_KEY)).not.toBeNull());
    fireEvent.click(btn());
    await waitFor(() => {
      const cart = JSON.parse(localStorage.getItem(CART_STORAGE_KEY)!) as {
        items: Array<{ key: string; quantity: number }>;
      };
      const line = cart.items.find((i) => i.key === `product:${p.id}`);
      expect(line!.quantity).toBe(1);
    });
  });
});

describe("Favorite (heart) toggle", () => {
  it("has a heart button, not pressed initially (matches ProductCard's 'Add to favourites')", async () => {
    await renderPage(AVAILABLE);
    const fav = screen.getByRole("button", { name: "Add to favourites" });
    expect(fav.getAttribute("aria-pressed")).toBe("false");
  });

  it("toggles aria-pressed on click, and back off on a second click", async () => {
    await renderPage(AVAILABLE);
    const fav = screen.getByRole("button", { name: "Add to favourites" });
    fireEvent.click(fav);
    expect(fav.getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(fav);
    expect(fav.getAttribute("aria-pressed")).toBe("false");
  });

  it("clicking the heart does not also add the product to the cart", async () => {
    await renderPage(AVAILABLE);
    fireEvent.click(screen.getByRole("button", { name: "Add to favourites" }));
    expect(localStorage.getItem(CART_STORAGE_KEY)).toBeNull();
  });
});

/**
 * Gate g-core (jsdom) : rendu des composants UI avec les données réelles.
 */
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { createDb, type Db } from "@lf/db/connection";
import { listProducts } from "@lf/db/catalog";
import { ProductCard } from "@lf/ui/product/ProductCard";
import { formatPrice } from "@lf/ui/product/format";
import { FloatingObjects } from "@lf/ui/three/FloatingObjects";

let db: Db;

beforeAll(async () => {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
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
  db = await createDb({ dataDir: "memory://" });
}, 60_000);

afterEach(() => {
  cleanup();
});

afterAll(async () => {
  await db?.close();
});

/** Normalise les espaces (Intl utilise des espaces insécables). */
const norm = (s: string | null | undefined): string => (s ?? "").replace(/[\s  ]+/g, " ").trim();

describe("g-core (ui)", () => {
  it("2. listProducts -> ProductCard rend chaque produit (nom et prix formaté)", async () => {
    const products = await listProducts({}, db);
    expect(products.length).toBeGreaterThan(0);
    for (const product of products) {
      const { container, unmount } = render(<ProductCard product={product} />);
      const text = norm(container.textContent);
      expect(text).toContain(norm(product.name));
      expect(text).toContain(norm(formatPrice(product.price)));
      const priceEl = container.querySelector(`[data-price="${product.price}"]`);
      expect(priceEl).not.toBeNull();
      unmount();
    }
  }, 60_000);

  it("4. FloatingObjects rend son fallback en jsdom", () => {
    const { container } = render(<FloatingObjects />);
    const el = container.querySelector('[data-render="fallback"]');
    expect(el).not.toBeNull();
    expect(container.querySelector('[data-render="webgl"]')).toBeNull();
  });
});

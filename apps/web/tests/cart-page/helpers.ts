/**
 * Shared test fixtures for the standalone /panier cart page (post cart/
 * checkout split): CartItemsList shows an editable line per cart item, a
 * subtotal and a "Proceed to checkout" link to /panier/commande. Not a test
 * file itself — imported by the `*.test.tsx` files in this directory.
 */
import { vi } from "vitest";
import { cleanup } from "@testing-library/react";
import { CART_STORAGE_KEY } from "@lf/ui/cart/use-cart";
import { serializeCart, type CartItem } from "@lf/core/cart";

export const product = (over: Partial<CartItem> = {}): CartItem => ({
  key: "product:p1",
  kind: "product",
  productId: "p1",
  customizationId: null,
  name: "Studded Bag Burgundy",
  unitPrice: 22900,
  quantity: 1,
  imageKey: "img/p1.jpg",
  isUnique: false,
  ...over,
});

export const custom = (over: Partial<CartItem> = {}): CartItem => ({
  key: "customization:c1",
  kind: "customization",
  productId: null,
  customizationId: "c1",
  name: "Custom bag",
  unitPrice: 15000,
  quantity: 1,
  imageKey: "custom:c1",
  isUnique: true,
  ...over,
});

export const seed = (items: CartItem[]): void => {
  window.localStorage.setItem(CART_STORAGE_KEY, serializeCart({ items }));
};

export function installBrowserMocks(): void {
  window.matchMedia =
    window.matchMedia ||
    ((q: string) =>
      ({
        matches: false,
        media: q,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
      }) as unknown as MediaQueryList);
  (globalThis as unknown as { IntersectionObserver: unknown }).IntersectionObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
  };
}

export function teardownBrowserMocks(): void {
  cleanup();
  window.localStorage.clear();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
}

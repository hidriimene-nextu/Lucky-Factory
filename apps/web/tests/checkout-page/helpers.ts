/**
 * Shared test fixtures for the standalone /panier/commande checkout page
 * (screen 06 "Payment" of the UX mockup, after the cart/checkout split). Not
 * a test file itself — imported by the `*.test.tsx` files in this directory.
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

export const okResponse = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

/** A fully valid shipping address used across tests. */
export const VALID_ADDRESS = {
  fullName: "Emma Carter",
  line1: "421 Commonwealth Ave",
  city: "Boston",
  postalCode: "02215",
  country: "US",
};

export function installBrowserMocks(): {
  fetchMock: ReturnType<typeof vi.fn>;
  assignSpy: ReturnType<typeof vi.fn>;
} {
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
  const fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
  const assignSpy = vi.fn();
  const originalLocation = window.location;
  Object.defineProperty(window, "location", {
    configurable: true,
    value: {
      href: originalLocation.href,
      origin: originalLocation.origin,
      protocol: originalLocation.protocol,
      host: originalLocation.host,
      hostname: originalLocation.hostname,
      port: originalLocation.port,
      pathname: originalLocation.pathname,
      search: originalLocation.search,
      hash: originalLocation.hash,
      assign: assignSpy,
      replace: vi.fn(),
      reload: vi.fn(),
      toString: () => originalLocation.href,
    },
  });
  return { fetchMock, assignSpy };
}

export function teardownBrowserMocks(): void {
  cleanup();
  window.localStorage.clear();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
}

/**
 * The checkout now lives on its own route, /panier/commande, separate from
 * the cart list at /panier. Checkout requires an account: a signed-out
 * visitor is redirected to /connexion (see /panier, which stays open to
 * guests, for the cart itself).
 */
import { describe, it, expect, afterEach, beforeEach, vi } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import type { ReactElement } from "react";

const getCurrentUser = vi.hoisted(() => vi.fn());
const redirect = vi.hoisted(() => vi.fn((url: string) => { throw new Error(`REDIRECT:${url}`); }));

vi.mock("../../lib/auth", () => ({ getCurrentUser }));
vi.mock("next/navigation", () => ({ redirect }));

const SIGNED_IN_USER = {
  id: "a0000000-0000-4000-8000-000000000002",
  email: "camille.dubois@example.fr",
  name: "Camille Dubois",
  role: "client" as const,
  createdAt: "2026-01-01T00:00:00.000Z",
};

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn());
  (globalThis as unknown as { IntersectionObserver: unknown }).IntersectionObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
  };
  getCurrentUser.mockReset();
  redirect.mockClear();
});

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  vi.unstubAllGlobals();
});

describe("/panier/commande page", () => {
  it("renders the h1 'Checkout' and the checkout view (empty state) when signed in", async () => {
    getCurrentUser.mockResolvedValue(SIGNED_IN_USER);
    const PageModule = await import("../../app/panier/commande/page");
    const Page = PageModule.default as unknown as () => ReactElement | Promise<ReactElement>;
    const out = Page();
    render(out instanceof Promise ? await out : out);
    const h1 = screen.getByRole("heading", { level: 1 });
    expect(h1.textContent).toBe("Checkout");
    expect(await screen.findByText(/Your cart is empty/i)).toBeTruthy();
  });

  it("redirects a signed-out visitor to /connexion", async () => {
    getCurrentUser.mockResolvedValue(null);
    const PageModule = await import("../../app/panier/commande/page");
    const Page = PageModule.default as unknown as () => ReactElement | Promise<ReactElement>;
    await expect(Promise.resolve(Page())).rejects.toThrow("REDIRECT:/connexion?next=/panier/commande");
  });

  it("exports metadata with title 'Checkout'", async () => {
    const PageModule = await import("../../app/panier/commande/page");
    const metadata = (PageModule as unknown as { metadata?: { title?: unknown } }).metadata;
    expect(metadata?.title).toBe("Checkout");
  });
});

import { describe, it, expect, afterEach, beforeEach, vi } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import type { ReactElement } from "react";

const getCurrentUser = vi.hoisted(() => vi.fn());
vi.mock("../../lib/auth", () => ({ getCurrentUser }));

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
  getCurrentUser.mockReset().mockResolvedValue(null);
});

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  vi.unstubAllGlobals();
});

describe("/panier page", () => {
  it("renders the h1 'Cart' and the cart items list (empty state), signed-out visitors included", async () => {
    const PageModule = await import("../../app/panier/page");
    const Page = PageModule.default as unknown as () => ReactElement | Promise<ReactElement>;
    const out = Page();
    render(out instanceof Promise ? await out : out);
    const h1 = screen.getByRole("heading", { level: 1 });
    expect(h1.textContent).toBe("Cart");
    expect(await screen.findByText(/Your cart is empty/i)).toBeTruthy();
  });

  it("does not redirect a signed-out visitor away: the cart stays open to guests", async () => {
    getCurrentUser.mockResolvedValue(null);
    const PageModule = await import("../../app/panier/page");
    const Page = PageModule.default as unknown as () => ReactElement | Promise<ReactElement>;
    const out = Page();
    await expect(out instanceof Promise ? out : Promise.resolve(out)).resolves.toBeTruthy();
  });

  it("exports metadata with title 'Cart'", async () => {
    const PageModule = await import("../../app/panier/page");
    const metadata = (PageModule as unknown as { metadata?: { title?: unknown } }).metadata;
    expect(metadata?.title).toBe("Cart");
  });
});

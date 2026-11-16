import { describe, it, expect, afterEach, beforeEach, vi } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import type { ReactElement } from "react";
import * as PageModule from "../../app/panier/page";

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
});

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  vi.unstubAllGlobals();
});

describe("/panier page", () => {
  it("renders the h1 'Votre panier' and the cart view", async () => {
    const Page = PageModule.default as unknown as () => ReactElement | Promise<ReactElement>;
    const out = Page();
    render(out instanceof Promise ? await out : out);
    const h1 = screen.getByRole("heading", { level: 1 });
    expect(h1.textContent).toBe("Votre panier");
    expect(await screen.findByText(/Votre panier est vide/)).toBeTruthy();
  });

  it("exports metadata with title 'Panier'", () => {
    const metadata = (PageModule as unknown as { metadata?: { title?: unknown } }).metadata;
    expect(metadata?.title).toBe("Panier");
  });
});

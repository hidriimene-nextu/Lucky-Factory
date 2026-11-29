import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { closeDb } from "@lf/db/connection";
import { goToOptions, mockFetch, stubBrowser } from "./helpers";

// La page est réservée aux comptes connectés.
const SESSION = vi.hoisted(() => ({ signedIn: true }));
vi.mock("../../lib/auth", async (orig) => ({
  ...(await orig<typeof import("../../lib/auth")>()),
  getCurrentUser: vi.fn(async () =>
    SESSION.signedIn
      ? { id: "a0000000-0000-4000-8000-000000000002", email: "camille.dubois@example.fr", name: "Camille", role: "client", createdAt: new Date() }
      : null,
  ),
}));
vi.mock("next/navigation", async (orig) => ({
  ...(await orig<typeof import("next/navigation")>()),
  redirect: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`);
  }),
}));

beforeEach(() => {
  process.env.LF_PGLITE_DIR = "memory://";
  stubBrowser();
});

afterEach(async () => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
  await closeDb();
});

describe("page /personnaliser", () => {
  it("is open to signed-out visitors (they sign in only when adding to the cart)", async () => {
    SESSION.signedIn = false;
    try {
      const mod = await import("../../app/personnaliser/page");
      mockFetch();
      render(await mod.default());
      expect(screen.getByRole("heading", { level: 1 }).textContent ?? "").toMatch(/Create your bag/i);
    } finally {
      SESSION.signedIn = true;
    }
  }, 60_000);

  it("is dynamic and renders a 'Create your bag' h1, with Handles/Details but no model picker", async () => {
    const mod = await import("../../app/personnaliser/page");
    expect(mod.dynamic).toBe("force-dynamic");
    mockFetch();
    render(await mod.default());
    const h1 = screen.getByRole("heading", { level: 1 });
    expect(h1.textContent ?? "").toMatch(/Create your bag/i);
    await goToOptions();
    // Every bag shares the same shape now: no "choose your model" group, and
    // the only radios left are the Handles options (not a bag-shape choice).
    expect(screen.queryByRole("group", { name: /^model$/i })).toBeNull();
    expect(screen.queryByRole("radio", { name: /lucky (hobo|denim|baguette|tote)/i })).toBeNull();
    expect(screen.getByRole("group", { name: /Handles/i })).toBeTruthy();
    expect(screen.getAllByRole("checkbox").length).toBeGreaterThan(0);
  }, 60_000);
});

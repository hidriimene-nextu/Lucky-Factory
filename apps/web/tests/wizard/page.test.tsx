import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { closeDb } from "@lf/db/connection";
import { goToOptions, mockFetch, stubBrowser } from "./helpers";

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

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { closeDb } from "@lf/db/connection";
import { listBagModels } from "@lf/db/catalog";
import { goToModel, mockFetch, stubBrowser } from "./helpers";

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
  it("is dynamic and renders a 'Create your bag' h1 with the 4 catalog models", async () => {
    const mod = await import("../../app/personnaliser/page");
    expect(mod.dynamic).toBe("force-dynamic");
    mockFetch();
    render(await mod.default());
    const h1 = screen.getByRole("heading", { level: 1 });
    expect(h1.textContent ?? "").toMatch(/Create your bag/i);
    await goToModel();
    const models = await listBagModels();
    expect(models.length).toBe(4);
    for (const m of models) {
      expect(screen.getByRole("radio", { name: new RegExp(m.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")) })).toBeTruthy();
    }
  }, 60_000);
});

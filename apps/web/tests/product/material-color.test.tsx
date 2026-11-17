/**
 * Product detail page — "Material" pill row and "Color – X" swatch row.
 *
 * Mockup (screen 03): a row of material pills (the active material
 * highlighted) and a row of round color swatches labelled "Color – <Name>",
 * both linking to sibling products of the same bag model. Expected to fail
 * (red) until the redesigned page/components exist.
 */
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";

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
import { getFabricById, getProductBySlug, listProducts } from "@lf/db/catalog";
import { MATERIAL_LABELS } from "@lf/ui/product/format";
import type { Product } from "@lf/core/schemas";

// All three share bag model "lucky-denim" (b0000000-0000-4000-8000-000000000001):
//  - lucky-denim-indigo   : material "jean",         fabric color "indigo"
//  - lucky-denim-glacier  : material "jean",         fabric color "glacier blue"
//  - lucky-denim-rock     : material "simili-cuir",  fabric color "black"
const CURRENT = "lucky-denim-indigo";
const SAME_MATERIAL_SIBLING = "lucky-denim-glacier";
const OTHER_MATERIAL_SIBLING = "lucky-denim-rock";

async function loadPage() {
  return import("../../app/boutique/[slug]/page");
}

async function renderPage(slug: string) {
  const mod = await loadPage();
  const ui = await mod.default({ params: Promise.resolve({ slug }) });
  return render(ui);
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

async function siblingsSharingModel(product: Product): Promise<Product[]> {
  const all = await listProducts();
  return all.filter((p) => p.bagModelId === product.bagModelId);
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

describe("Material row", () => {
  it("renders one pill per distinct material among products of the same bag model", async () => {
    const current = await getProductBySlug(CURRENT);
    if (!current) throw new Error("seed product missing");
    const siblings = await siblingsSharingModel(current);
    const materials = [...new Set(siblings.map((p) => p.material))];
    expect(materials.sort()).toEqual(["jean", "simili-cuir"].sort());

    await renderPage(CURRENT);
    const materialRow = screen.getByRole("group", { name: /^material$/i });
    for (const m of materials) {
      expect(materialRow.textContent).toContain(MATERIAL_LABELS[m]);
    }
  });

  it("marks the current product's material pill as the active one", async () => {
    await renderPage(CURRENT);
    const materialRow = screen.getByRole("group", { name: /^material$/i });
    const active = materialRow.querySelector('[aria-current="true"]');
    expect(active, "no active material pill").not.toBeNull();
    expect(active!.textContent).toContain(MATERIAL_LABELS.jean);
  });

  it("links the other material's pill to a sibling product with that material", async () => {
    const other = await getProductBySlug(OTHER_MATERIAL_SIBLING);
    if (!other) throw new Error("seed product missing");
    await renderPage(CURRENT);
    const materialRow = screen.getByRole("group", { name: /^material$/i });
    const link = Array.from(materialRow.querySelectorAll<HTMLAnchorElement>("a[href]")).find(
      (a) => a.getAttribute("href") === `/boutique/${other.slug}`,
    );
    expect(link, `pill linking to ${other.slug}`).toBeDefined();
    expect(link!.textContent).toContain(MATERIAL_LABELS["simili-cuir"]);
  });
});

describe("Color row", () => {
  it("shows a 'Color – <Current color>' heading", async () => {
    const current = await getProductBySlug(CURRENT);
    if (!current) throw new Error("seed product missing");
    const fabric = await getFabricById(current.fabricId);
    if (!fabric) throw new Error("seed fabric missing");

    await renderPage(CURRENT);
    expect(document.body.textContent).toContain(`Color – ${capitalize(fabric.color)}`);
  });

  it("renders one round swatch per distinct color among products of the same bag model", async () => {
    const current = await getProductBySlug(CURRENT);
    if (!current) throw new Error("seed product missing");
    const siblings = await siblingsSharingModel(current);
    const fabrics = await Promise.all(siblings.map((p) => getFabricById(p.fabricId)));
    const colors = [...new Set(fabrics.map((f) => f?.color).filter(Boolean))];
    expect(colors.sort()).toEqual(["indigo", "glacier blue", "black"].sort());

    await renderPage(CURRENT);
    const colorRow = screen.getByRole("group", { name: /^color/i });
    const swatches = colorRow.querySelectorAll("button, a");
    expect(swatches.length).toBe(colors.length);
  });

  it("links the other colors' swatches to the matching sibling products", async () => {
    const glacier = await getProductBySlug(SAME_MATERIAL_SIBLING);
    const rock = await getProductBySlug(OTHER_MATERIAL_SIBLING);
    if (!glacier || !rock) throw new Error("seed product missing");

    await renderPage(CURRENT);
    const colorRow = screen.getByRole("group", { name: /^color/i });
    const hrefs = Array.from(colorRow.querySelectorAll<HTMLAnchorElement>("a[href]")).map((a) =>
      a.getAttribute("href"),
    );
    expect(hrefs).toContain(`/boutique/${glacier.slug}`);
    expect(hrefs).toContain(`/boutique/${rock.slug}`);
  });
});

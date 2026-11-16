import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { closeDb, getDb } from "@lf/db/connection";
import { listProducts } from "@lf/db/catalog";
import { MATERIAL_LABELS } from "@lf/ui/product/format";
import { getImage } from "../../lib/images";
import Page, { metadata } from "../../app/boutique/page";

beforeAll(() => {
  process.env.LF_PGLITE_DIR = "memory://";
  delete process.env.DATABASE_URL;
  if (!window.matchMedia) {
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
  }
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
  vi.stubGlobal("IntersectionObserver", IO);
  window.IntersectionObserver = IO as unknown as typeof IntersectionObserver;
});

afterEach(async () => {
  cleanup();
  await closeDb();
});

afterAll(() => {
  vi.unstubAllGlobals();
});

async function renderPage(params: { matiere?: string } = {}) {
  const ui = await Page({ searchParams: Promise.resolve(params) });
  return render(ui);
}

/** Liens de fiches produits : /boutique/<slug>. */
function productLinks(container: HTMLElement): HTMLAnchorElement[] {
  return Array.from(container.querySelectorAll<HTMLAnchorElement>("a[href]")).filter((a) =>
    /^\/boutique\/[^/?#]+$/.test(a.getAttribute("href") ?? ""),
  );
}

function filterLink(container: HTMLElement, href: string): HTMLAnchorElement | undefined {
  return Array.from(container.querySelectorAll<HTMLAnchorElement>("a[href]")).find(
    (a) => a.getAttribute("href") === href,
  );
}

const text = (el: HTMLElement) => (el.textContent ?? "").replace(/\s+/g, " ");

describe("page /boutique", () => {
  it("affiche le titre h1 « La collection »", async () => {
    const { container } = await renderPage();
    const h1 = container.querySelector("h1");
    expect(h1).not.toBeNull();
    expect(h1!.textContent?.trim()).toBe("La collection");
  });

  it("affiche les 12 produits sans filtre", async () => {
    const { container } = await renderPage();
    const hrefs = productLinks(container).map((a) => a.getAttribute("href"));
    expect(new Set(hrefs).size).toBe(12);
    expect(hrefs).toContain("/boutique/lucky-denim-indigo");
  });

  it("affiche le nombre de pièces « 12 pièces »", async () => {
    const { container } = await renderPage();
    expect(text(container)).toMatch(/\b12 pièces\b/);
  });

  it("filtre par matière jean : 4 produits et « 4 pièces »", async () => {
    const { container } = await renderPage({ matiere: "jean" });
    const hrefs = new Set(productLinks(container).map((a) => a.getAttribute("href")));
    expect(hrefs.size).toBe(4);
    const jeans = await listProducts({ material: "jean" });
    for (const p of jeans) expect(hrefs.has(`/boutique/${p.slug}`)).toBe(true);
    expect(text(container)).toMatch(/\b4 pièces\b/);
    expect(text(container)).not.toMatch(/\b12 pièces\b/);
  });

  it("affiche « 1 pièce » au singulier pour une matière à un seul produit", async () => {
    const all = await listProducts();
    const counts = new Map<string, number>();
    for (const p of all) counts.set(p.material, (counts.get(p.material) ?? 0) + 1);
    const single = [...counts.entries()].find(([, n]) => n === 1)?.[0];
    expect(single).toBeDefined();
    const { container } = await renderPage({ matiere: single });
    expect(productLinks(container)).toHaveLength(1);
    expect(text(container)).toMatch(/\b1 pièce\b/);
    expect(text(container)).not.toMatch(/\b1 pièces\b/);
  });

  it("marque le filtre actif avec aria-current=\"page\"", async () => {
    const { container } = await renderPage({ matiere: "jean" });
    const jean = filterLink(container, "/boutique?matiere=jean");
    expect(jean).toBeDefined();
    expect(jean!.getAttribute("aria-current")).toBe("page");
    expect(jean!.textContent).toContain(MATERIAL_LABELS.jean);
    const toutes = filterLink(container, "/boutique");
    expect(toutes).toBeDefined();
    expect(toutes!.getAttribute("aria-current")).not.toBe("page");
    const current = container.querySelectorAll('[aria-current="page"]');
    expect(current).toHaveLength(1);
  });

  it("propose un lien « Toutes » vers /boutique, actif sans filtre", async () => {
    const { container } = await renderPage();
    const toutes = filterLink(container, "/boutique");
    expect(toutes).toBeDefined();
    expect(toutes!.textContent).toContain("Toutes");
    expect(toutes!.getAttribute("aria-current")).toBe("page");
  });

  it("propose un lien de filtre pour chaque matière présente (libellé MATERIAL_LABELS), et pas pour les absentes", async () => {
    const { container } = await renderPage();
    const all = await listProducts();
    const present = [...new Set(all.map((p) => p.material))];
    for (const m of present) {
      const link = filterLink(container, `/boutique?matiere=${m}`);
      expect(link, `lien pour ${m}`).toBeDefined();
      expect(link!.textContent).toContain(MATERIAL_LABELS[m]);
    }
    expect(present).not.toContain("autre");
    expect(filterLink(container, "/boutique?matiere=autre")).toBeUndefined();
  });

  it("ignore une matière invalide et affiche les 12 produits", async () => {
    const { container } = await renderPage({ matiere: "plastique" });
    expect(new Set(productLinks(container).map((a) => a.getAttribute("href"))).size).toBe(12);
    expect(text(container)).toMatch(/\b12 pièces\b/);
  });

  it("affiche « Aucune pièce » et un lien vers /boutique quand le filtre ne renvoie rien", async () => {
    const { container } = await renderPage({ matiere: "autre" });
    expect(productLinks(container)).toHaveLength(0);
    expect(text(container)).toContain("Aucune pièce");
    expect(filterLink(container, "/boutique")).toBeDefined();
  });

  it("affiche « Aucune pièce » après suppression des produits d'une matière présente", async () => {
    const db = await getDb();
    await db.query("DELETE FROM order_items WHERE product_id IN (SELECT id FROM products WHERE material = $1)", [
      "tweed",
    ]).catch(() => undefined);
    await db.query("DELETE FROM products WHERE material = $1", ["tweed"]);
    const { container } = await renderPage({ matiere: "tweed" });
    expect(productLinks(container)).toHaveLength(0);
    expect(text(container)).toContain("Aucune pièce");
  });

  it("utilise getImage(slug).src pour les images des cartes", async () => {
    const { container } = await renderPage();
    const all = await listProducts();
    const srcs = Array.from(container.querySelectorAll("img")).map((img) => img.getAttribute("src"));
    for (const p of all) expect(srcs).toContain(getImage(p.slug).src);
  });

  it("exporte metadata.title « La collection »", () => {
    expect(metadata).toBeDefined();
    expect((metadata as { title?: unknown }).title).toBe("La collection");
  });
});

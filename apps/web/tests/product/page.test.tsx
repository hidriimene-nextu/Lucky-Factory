import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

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
import { getBagModelById, getFabricById, getProductBySlug } from "@lf/db/catalog";
import { formatPrice, MATERIAL_LABELS } from "@lf/ui/product/format";
import { CART_STORAGE_KEY } from "@lf/ui/cart/use-cart";
import { getImage } from "../../lib/images";

const AVAILABLE = "lucky-tote-velours"; // stock 1, pièce unique
const MATERIAL_SLUG = "lucky-denim-rock"; // simili-cuir -> « Simili cuir »
const SOLD_OUT = "lucky-denim-indigo"; // stock 0

const norm = (s: string | null | undefined): string =>
  (s ?? "").replace(/[\s  ]+/g, " ").trim();

async function loadPage() {
  return import("../../app/boutique/[slug]/page");
}

async function renderPage(slug: string) {
  const mod = await loadPage();
  const ui = await mod.default({ params: Promise.resolve({ slug }) });
  return render(ui);
}

async function product(slug: string) {
  const p = await getProductBySlug(slug);
  if (!p) throw new Error(`seed product missing: ${slug}`);
  return p;
}

const bodyText = () => norm(document.body.textContent);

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

describe("page produit /boutique/[slug]", () => {
  it("affiche le nom du produit en h1", async () => {
    const p = await product(AVAILABLE);
    await renderPage(AVAILABLE);
    const h1 = screen.getByRole("heading", { level: 1 });
    expect(norm(h1.textContent)).toContain(p.name);
  });

  it("affiche le prix formaté", async () => {
    const p = await product(AVAILABLE);
    await renderPage(AVAILABLE);
    expect(bodyText()).toContain(norm(formatPrice(p.price)));
  });

  it("affiche le libellé de la matière", async () => {
    const p = await product(MATERIAL_SLUG);
    await renderPage(MATERIAL_SLUG);
    expect(bodyText()).toContain(MATERIAL_LABELS[p.material]);
  });

  it("affiche l'histoire du produit", async () => {
    const p = await product(AVAILABLE);
    await renderPage(AVAILABLE);
    expect(bodyText()).toContain(norm(p.story));
  });

  it("affiche l'histoire et l'origine du tissu", async () => {
    const p = await product(AVAILABLE);
    const fabric = await getFabricById(p.fabricId);
    expect(fabric).not.toBeNull();
    await renderPage(AVAILABLE);
    expect(bodyText()).toContain(norm(fabric!.story));
    expect(bodyText()).toContain(norm(fabric!.origin));
  });

  it("affiche le modèle et ses dimensions L × H × P cm", async () => {
    const p = await product(AVAILABLE);
    const model = await getBagModelById(p.bagModelId);
    expect(model).not.toBeNull();
    await renderPage(AVAILABLE);
    expect(bodyText()).toContain(model!.name);
    expect(bodyText()).toContain(`${model!.sizeCm.w} × ${model!.sizeCm.h} × ${model!.sizeCm.d} cm`);
  });

  it("affiche une image par clé avec un alt contenant le nom, et « Pièce unique »", async () => {
    const p = await product(AVAILABLE);
    const { container } = await renderPage(AVAILABLE);
    const imgs = Array.from(container.querySelectorAll("img"));
    for (const key of p.imageKeys) {
      const src = getImage(key).src;
      const img = imgs.find((i) => (i.getAttribute("src") ?? "").includes(src));
      expect(img, `image ${src}`).toBeDefined();
      expect(img!.getAttribute("alt") ?? "").toContain(p.name);
    }
    expect(bodyText()).toContain("Pièce unique");
  });

  it("appelle notFound() pour un slug inconnu", async () => {
    const mod = await loadPage();
    await expect(
      mod.default({ params: Promise.resolve({ slug: "sac-qui-n-existe-pas" }) }),
    ).rejects.toThrow("NEXT_NOT_FOUND");
    const nav = await import("next/navigation");
    expect(nav.notFound).toHaveBeenCalled();
  });

  it("« Ajouter au panier » écrit la ligne product:<id> dans lf-cart", async () => {
    const p = await product(AVAILABLE);
    await renderPage(AVAILABLE);
    fireEvent.click(screen.getByRole("button", { name: /Ajouter au panier/ }));
    await waitFor(() => {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      expect(raw).not.toBeNull();
      const cart = JSON.parse(raw!) as { items: Array<{ key: string; quantity: number }> };
      const line = cart.items.find((i) => i.key === `product:${p.id}`);
      expect(line).toBeDefined();
      expect(line!.quantity).toBe(1);
    });
  });

  it("affiche « Ajouté ✓ » et un lien « Voir le panier » vers /panier après ajout", async () => {
    await renderPage(AVAILABLE);
    fireEvent.click(screen.getByRole("button", { name: /Ajouter au panier/ }));
    await waitFor(() => {
      expect(bodyText()).toContain("Ajouté ✓");
      const link = screen.getByRole("link", { name: /Voir le panier/ });
      expect(link.getAttribute("href")).toBe("/panier");
    });
  });

  it("désactive le bouton avec « Épuisé » quand le stock est à 0", async () => {
    await renderPage(SOLD_OUT);
    const btn = screen.getByRole("button", { name: /Épuisé/ }) as HTMLButtonElement;
    expect(btn.disabled).toBe(true);
    expect(screen.queryByRole("button", { name: /Ajouter au panier/ })).toBeNull();
  });

  it("generateMetadata renvoie le nom en titre et la première phrase en description", async () => {
    const p = await product(AVAILABLE);
    const mod = await loadPage();
    const meta = await mod.generateMetadata({ params: Promise.resolve({ slug: AVAILABLE }) });
    expect(meta.title).toBe(p.name);
    // « Cabas en velours côtelé lilas, poche zippée. » : une seule phrase
    expect(meta.description).toBe("Cabas en velours côtelé lilas, poche zippée.");
  });
});

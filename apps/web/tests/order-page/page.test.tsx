import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";

vi.mock("next/navigation", () => ({
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
  redirect: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`);
  }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => "/commande",
  useSearchParams: () => new URLSearchParams(),
}));

process.env.LF_PGLITE_DIR = "memory://";

import { closeDb } from "@lf/db/connection";
import { formatPrice } from "@lf/ui/product/format";

const DELIVERED = "f0000000-0000-4000-8000-000000000001"; // 2 items, 34800, shipping 0
const PAID = "f0000000-0000-4000-8000-000000000002"; // standard, paid
const CUSTOM = "f0000000-0000-4000-8000-000000000003"; // awaiting_garment
const UNKNOWN = "f0000000-0000-4000-8000-0000000000ff";

const PAGE_PATH = "../../app/commande/[id]/page";

const norm = (s: string | null | undefined): string =>
  (s ?? "").replace(/[\s  ]+/g, " ").trim();
const bodyText = () => norm(document.body.textContent);
const ref = (id: string) => id.slice(0, 8).toUpperCase();

async function renderPage(id: string, search: { paiement?: string } = {}) {
  const mod = await import(/* @vite-ignore */ PAGE_PATH);
  const ui = await mod.default({
    params: Promise.resolve({ id }),
    searchParams: Promise.resolve(search),
  });
  return render(ui);
}

function timeline(): HTMLOListElement {
  const lists = Array.from(document.querySelectorAll("ol"));
  const ol = lists.find((l) => /Payée/.test(l.textContent ?? "") && /Livrée/.test(l.textContent ?? ""));
  if (!ol) throw new Error("timeline <ol> not found");
  return ol as HTMLOListElement;
}

function step(ol: HTMLElement, label: string): HTMLElement {
  const li = Array.from(ol.querySelectorAll("li")).find((el) => norm(el.textContent).includes(label));
  if (!li) throw new Error(`step not found: ${label}`);
  return li as HTMLElement;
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
});

afterEach(() => cleanup());

afterAll(async () => {
  await closeDb();
});

describe("order page /commande/[id]", () => {
  it("calls notFound for an unknown order id", async () => {
    await expect(renderPage(UNKNOWN)).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("calls notFound for an invalid uuid", async () => {
    await expect(renderPage("not-a-uuid")).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("shows an h1 containing Merci for a paid order", async () => {
    await renderPage(PAID);
    const h1 = screen.getByRole("heading", { level: 1 });
    expect(norm(h1.textContent)).toContain("Merci");
  });

  it("shows the order reference (first 8 chars, uppercase)", async () => {
    await renderPage(PAID);
    expect(bodyText()).toContain(ref(PAID));
  });

  it("lists items with name × qty, line totals, and Sous-total / Livraison Offerte / Total", async () => {
    await renderPage(DELIVERED);
    const text = bodyText();
    expect(text).toMatch(/Lucky Denim Indigo\s*×\s*1/);
    expect(text).toMatch(/Lucky Tote Denim\s*×\s*1/);
    expect(text).toContain(norm(formatPrice(14900)));
    expect(text).toContain(norm(formatPrice(19900)));
    expect(text).toContain("Sous-total");
    expect(text).toMatch(/Livraison\s*Offerte/);
    expect(text).toContain("Total");
    expect(text).toContain(norm(formatPrice(34800)));
  });

  it("marks every standard step done for a delivered order", async () => {
    await renderPage(DELIVERED);
    const ol = timeline();
    for (const label of ["Payée", "En préparation", "Expédiée", "Livrée"]) {
      expect(step(ol, label).getAttribute("data-state")).toBe("done");
    }
  });

  it("custom awaiting_garment order: current step is Vêtement attendu and garment block shows address + reference", async () => {
    await renderPage(CUSTOM);
    const ol = timeline();
    const labels = Array.from(ol.querySelectorAll("li")).map((li) => norm(li.textContent));
    for (const l of ["Payée", "Vêtement attendu", "Vêtement reçu", "En confection", "Expédiée", "Livrée"]) {
      expect(labels.some((t) => t.includes(l))).toBe(true);
    }
    const current = ol.querySelector('[aria-current="step"]');
    expect(current).not.toBeNull();
    expect(norm(current!.textContent)).toContain("Vêtement attendu");
    expect(step(ol, "Payée").getAttribute("data-state")).toBe("done");

    const heading = screen.getByText(/Envoyez-nous votre vêtement/);
    const block = (heading.closest("section, aside, div") ?? document.body) as HTMLElement;
    const blockText = norm(block.textContent);
    expect(blockText).toContain("Lucky Factory – Atelier, Bordeaux");
    expect(blockText).toContain(ref(CUSTOM));
  });

  it("paid standard order has no garment block", async () => {
    await renderPage(PAID);
    expect(bodyText()).not.toContain("Envoyez-nous votre vêtement");
  });

  it("shows a Paiement confirmé status banner when paiement=ok", async () => {
    await renderPage(PAID, { paiement: "ok" });
    const banners = screen.getAllByRole("status");
    expect(banners.some((b) => norm(b.textContent).includes("Paiement confirmé"))).toBe(true);
  });
});

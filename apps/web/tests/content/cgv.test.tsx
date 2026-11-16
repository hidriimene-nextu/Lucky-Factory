import { render, cleanup } from "@testing-library/react";
import { afterEach, beforeAll, describe, it, expect } from "vitest";
import type { ReactNode } from "react";

beforeAll(() => {
  if (!window.matchMedia) {
    (window as any).matchMedia = (q: string) => ({
      matches: false, media: q, onchange: null,
      addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent() { return false; },
    });
  }
  if (!(globalThis as any).IntersectionObserver) {
    (globalThis as any).IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} takeRecords() { return []; } };
  }
});
afterEach(() => cleanup());

const norm = (s: string | null | undefined) =>
  (s ?? "").replace(/[   ]/g, " ").replace(/\s+/g, " ").trim();

async function renderPage(mod: { default: (...a: any[]) => any }) {
  const out = mod.default({ params: Promise.resolve({}), searchParams: Promise.resolve({}) });
  const node: ReactNode = out instanceof Promise ? await out : out;
  render(<>{node}</>);
  return norm(document.body.textContent);
}

const titleOf = (meta: any): string => {
  const t = meta?.title;
  if (typeof t === "string") return t;
  return t?.absolute ?? t?.default ?? "";
};

const headings = (tag: "h1" | "h2") =>
  Array.from(document.querySelectorAll(tag)).map((h) => norm(h.textContent));

const hrefs = () =>
  Array.from(document.querySelectorAll("a")).map((a) => a.getAttribute("href"));


const load = () => import("../../app/cgv/page");

describe("/cgv", () => {
  it("exports metadata title 'Conditions générales de vente'", async () => {
    expect(titleOf((await load()).metadata)).toBe("Conditions générales de vente");
  });
  it("has an h1 containing 'Conditions générales de vente'", async () => {
    await renderPage(await load());
    const h1 = headings("h1");
    expect(h1).toHaveLength(1);
    expect(h1[0]).toContain("Conditions générales de vente");
  });
  it.each(["Prix", "Livraison", "Droit de rétractation", "Pièces personnalisées"])(
    "has h2 section %s",
    async (h) => {
      await renderPage(await load());
      expect(headings("h2").some((t) => t.includes(h))).toBe(true);
    },
  );
  it("states the 14-day withdrawal right", async () => {
    expect(await renderPage(await load())).toMatch(/14 jours/);
  });
  it("excludes personalised items under L221-28 du Code de la consommation", async () => {
    const text = await renderPage(await load());
    expect(text).toMatch(/L\.? ?221-28/);
    expect(text).toMatch(/Code de la consommation/i);
  });
  it("lists shipping 6,90 € France", async () => {
    expect(await renderPage(await load())).toMatch(/6,90 ?€/);
  });
  it("lists shipping 11,90 € UE", async () => {
    expect(await renderPage(await load())).toMatch(/11,90 ?€/);
  });
  it("offers free shipping from 100 €", async () => {
    expect(await renderPage(await load())).toMatch(/offerte?s? (dès|à partir de) 100 ?€/i);
  });
});

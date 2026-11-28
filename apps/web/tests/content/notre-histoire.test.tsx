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
  (s ?? "").replace(/[   ]/g, " ").replace(/\s+/g, " ").trim();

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


const load = () => import("../../app/notre-histoire/page");

describe("/notre-histoire", () => {
  it("exports metadata title 'Our story'", async () => {
    expect(titleOf((await load()).metadata)).toBe("Our story");
  });
  it("has h1 'Our story'", async () => {
    await renderPage(await load());
    expect(headings("h1")).toEqual(["Our story"]);
  });
  it("mentions Boston", async () => {
    expect(await renderPage(await load())).toMatch(/Boston/);
  });
  it("names all three founders", async () => {
    const text = await renderPage(await load());
    expect(text).toMatch(/Camille Daguin/);
    expect(text).toMatch(/Joséphine Saint Ygnan/);
    expect(text).toMatch(/Imene Hidri/);
  });
  it("explains turning forgotten/sentimental clothes into premium bags", async () => {
    const text = await renderPage(await load());
    expect(text).toMatch(/clothes?|garments?/i);
    expect(text).toMatch(/forgotten|sentimental|memory|memories|keepsake/i);
    expect(text).toMatch(/bags?/i);
  });
  it("links to /personnaliser", async () => {
    await renderPage(await load());
    expect(hrefs()).toContain("/personnaliser");
  });
});

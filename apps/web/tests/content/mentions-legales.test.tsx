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


const load = () => import("../../app/mentions-legales/page");

describe("/mentions-legales", () => {
  it("exports metadata title 'Mentions légales'", async () => {
    expect(titleOf((await load()).metadata)).toBe("Mentions légales");
  });
  it("has h1 'Mentions légales'", async () => {
    await renderPage(await load());
    expect(headings("h1")).toEqual(["Mentions légales"]);
  });
  it.each(["Éditeur", "Hébergement", "Données personnelles"])("has h2 section %s", async (h) => {
    await renderPage(await load());
    expect(headings("h2").some((t) => t.includes(h))).toBe(true);
  });
  it("mentions SAS and Bordeaux", async () => {
    const text = await renderPage(await load());
    expect(text).toMatch(/\bSAS\b/);
    expect(text).toMatch(/Bordeaux/);
  });
  it("shows the [À compléter] placeholder", async () => {
    expect(await renderPage(await load())).toContain("[À compléter]");
  });
});

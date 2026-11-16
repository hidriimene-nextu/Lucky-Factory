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


const load = () => import("../../app/engagements/page");

describe("/engagements", () => {
  it("exports metadata title 'Nos engagements'", async () => {
    expect(titleOf((await load()).metadata)).toBe("Nos engagements");
  });
  it("has h1 'Nos engagements'", async () => {
    await renderPage(await load());
    expect(headings("h1")).toEqual(["Nos engagements"]);
  });
  it("cites 700 000 tonnes", async () => {
    expect(await renderPage(await load())).toMatch(/700 000 tonnes/);
  });
  it("states Made in France", async () => {
    expect(await renderPage(await load())).toMatch(/made in france|fabriqué(e|s)* en france/i);
  });
  it("names partners Croix-Rouge and Emmaüs", async () => {
    const text = await renderPage(await load());
    expect(text).toMatch(/Croix-Rouge/);
    expect(text).toMatch(/Emmaüs/);
  });
  it("links to /boutique", async () => {
    await renderPage(await load());
    expect(hrefs()).toContain("/boutique");
  });
});

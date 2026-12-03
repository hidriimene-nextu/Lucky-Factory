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


const load = () => import("../../app/mentions-legales/page");

describe("/mentions-legales", () => {
  it("exports metadata title 'Legal notice'", async () => {
    expect(titleOf((await load()).metadata)).toBe("Legal notice");
  });
  it("has h1 'Legal notice'", async () => {
    await renderPage(await load());
    expect(headings("h1")).toEqual(["Legal notice"]);
  });
  it.each(["Publisher", "Hosting", "Personal data"])("has h2 section %s", async (h) => {
    await renderPage(await load());
    expect(headings("h2").some((t) => t.includes(h))).toBe(true);
  });
  it("mentions the company name and Boston", async () => {
    const text = await renderPage(await load());
    expect(text).toMatch(/Lucky Factory, Inc\./);
    expect(text).toMatch(/Boston/);
  });
  it("no longer refers to GDPR or the CNIL", async () => {
    const text = await renderPage(await load());
    expect(text).not.toMatch(/GDPR|CNIL|Informatique/);
    expect(text).toMatch(/Massachusetts/);
  });
  it("has no [To be completed] placeholder left", async () => {
    expect(await renderPage(await load())).not.toContain("[To be completed]");
  });
});

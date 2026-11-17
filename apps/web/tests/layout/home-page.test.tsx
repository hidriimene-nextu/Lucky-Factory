import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { closeDb } from "@lf/db/connection";
import { listProducts } from "@lf/db/catalog";
import { getImage } from "../../lib/images";
import HomePage from "../../app/page";
import { stubBrowserApis } from "./setup-env";

/**
 * General integration checks for the redesigned (English-copy) homepage.
 * Detailed hero and section assertions live in home-hero.test.tsx and
 * home-sections.test.tsx; this file covers overall page wiring (image
 * manifest usage, ordering of the newest products) kept in English.
 */

beforeAll(() => {
  process.env.LF_PGLITE_DIR = "memory://";
  delete process.env.DATABASE_URL;
});

beforeEach(() => {
  stubBrowserApis();
});

afterEach(async () => {
  cleanup();
  await closeDb();
});

async function renderHome(): Promise<HTMLElement> {
  const { container } = render(await HomePage());
  return container;
}

function links(root: ParentNode): HTMLAnchorElement[] {
  return Array.from(root.querySelectorAll<HTMLAnchorElement>("a"));
}

function sectionByHeading(root: HTMLElement, text: string): HTMLElement | null {
  const heading = Array.from(root.querySelectorAll("h1,h2,h3")).find(
    (h) => (h.textContent ?? "").trim() === text,
  );
  return (heading?.closest("section") as HTMLElement | null) ?? null;
}

function imgSrcs(root: ParentNode): string[] {
  return Array.from(root.querySelectorAll("img")).map((i) => i.getAttribute("src") ?? "");
}

describe("HomePage", { timeout: 30_000 }, () => {
  it("renders the hero image from getImage('hero')", async () => {
    const c = await renderHome();
    expect(imgSrcs(c)).toContain(getImage("hero").src);
  });

  it("'New arrivals' shows the 4 newest nouveauté products in order", async () => {
    const expected = (await listProducts({ badge: "nouveaute" }))
      .slice(0, 4)
      .map((p) => `/boutique/${p.slug}`);
    const c = await renderHome();
    const section = sectionByHeading(c, "New arrivals");
    expect(section).not.toBeNull();
    const hrefs: string[] = [];
    for (const a of links(section!)) {
      const h = a.getAttribute("href") ?? "";
      if (/^\/boutique\/[^/]+$/.test(h) && !hrefs.includes(h)) hrefs.push(h);
    }
    expect(hrefs).toEqual(expected);
  });

  it("'New arrivals' card images use getImage(slug)", async () => {
    const expected = (await listProducts({ badge: "nouveaute" }))
      .slice(0, 4)
      .map((p) => getImage(p.slug).src);
    const c = await renderHome();
    const section = sectionByHeading(c, "New arrivals");
    expect(section).not.toBeNull();
    const srcs = imgSrcs(section!);
    for (const src of expected) expect(srcs).toContain(src);
  });

  it("the whole page is in English: no stray French marketing copy", async () => {
    const c = await renderHome();
    const text = c.textContent ?? "";
    for (const frenchPhrase of [
      "Des sacs uniques",
      "Découvrir la collection",
      "Personnaliser mon sac",
      "Nouveautés",
      "Comment ça marche",
      "Nos engagements",
      "La mode a déjà assez produit.",
    ]) {
      expect(text).not.toContain(frenchPhrase);
    }
  });
});

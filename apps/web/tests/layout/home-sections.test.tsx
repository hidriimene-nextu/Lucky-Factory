import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { closeDb } from "@lf/db/connection";
import { listProducts } from "@lf/db/catalog";
import HomePage from "../../app/page";
import { stubBrowserApis } from "./setup-env";

/**
 * Drives the sections below the hero on the redesigned homepage: a "New
 * arrivals" featured products grid, a "How it works" section (3-4 steps),
 * and a commitments / sustainability section — all restyled in the same
 * italic-bold editorial language as the mockup, all copy in English.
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

describe("Home sections below the hero (redesign)", { timeout: 30_000 }, () => {
  it("has a 'New arrivals' section (English heading, not 'Nouveautés')", async () => {
    const c = await renderHome();
    const section = sectionByHeading(c, "New arrivals");
    expect(section).not.toBeNull();
    expect(c.textContent ?? "").not.toContain("Nouveautés");
  });

  it("'New arrivals' shows a grid of product links with euro prices formatted en-IE", async () => {
    const products = (await listProducts({ badge: "nouveaute" })).slice(0, 4);
    const c = await renderHome();
    const section = sectionByHeading(c, "New arrivals");
    expect(section).not.toBeNull();

    const productLinks = new Set(
      links(section!)
        .map((a) => a.getAttribute("href") ?? "")
        .filter((h) => /^\/boutique\/[^/]+$/.test(h)),
    );
    expect(productLinks.size).toBe(products.length);

    const text = section!.textContent ?? "";
    for (const p of products) {
      const dollars = (p.price / 100).toFixed(2);
      expect(text).toContain(`$${dollars}`);
    }
  });

  it("has a 'How it works' section (English heading, not 'Comment ça marche')", async () => {
    const c = await renderHome();
    const section = sectionByHeading(c, "How it works");
    expect(section).not.toBeNull();
    expect(c.textContent ?? "").not.toContain("Comment ça marche");
  });

  it("'How it works' lists between 3 and 4 numbered steps in English", async () => {
    const c = await renderHome();
    const section = sectionByHeading(c, "How it works");
    expect(section).not.toBeNull();
    const items = section!.querySelectorAll("ol > li, ul > li");
    expect(items.length).toBeGreaterThanOrEqual(3);
    expect(items.length).toBeLessThanOrEqual(4);
    const text = section!.textContent ?? "";
    expect(text).not.toMatch(/Photographiez|l['’]IA analyse|Choisissez|Recevez/);
  });

  it("has a commitments / sustainability section restyled in bold italic editorial language", async () => {
    const c = await renderHome();
    const heading = Array.from(c.querySelectorAll("h1,h2,h3")).find((h) =>
      /commitment|sustainab/i.test(h.textContent ?? ""),
    );
    expect(heading).toBeDefined();
    expect((heading!.className ?? "")).toMatch(/italic/);
    expect((heading!.className ?? "")).toMatch(/font-(bold|black|semibold|extrabold)/);
  });

  it("the commitments section has no leftover French copy", async () => {
    const c = await renderHome();
    const heading = Array.from(c.querySelectorAll("h1,h2,h3")).find((h) =>
      /commitment|sustainab/i.test(h.textContent ?? ""),
    );
    expect(heading).toBeDefined();
    const section = heading!.closest("section") as HTMLElement | null;
    expect(section).not.toBeNull();
    const text = section!.textContent ?? "";
    expect(text).not.toContain("La mode a déjà assez produit.");
    expect(text).not.toContain("Nos engagements");
  });
});

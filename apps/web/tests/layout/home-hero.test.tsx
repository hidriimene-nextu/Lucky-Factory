import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { closeDb } from "@lf/db/connection";
import { getImage } from "../../lib/images";
import HomePage from "../../app/page";
import { stubBrowserApis } from "./setup-env";

/**
 * Drives the redesigned hero to match screen 01 ("HOME — DESKTOP") of the UX
 * mockup: large rounded hero card with getImage('hero'), bold italic white
 * headline with a lilac accent, a subtitle, two CTAs (ivory "Shop the
 * collection →" -> /boutique, lilac "Create your bag +" -> /personnaliser),
 * a chrome/3D decorative star, and the shared ReassuranceBar rendered right
 * below the hero. All copy must be in English.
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

function linkByText(root: ParentNode, text: string): HTMLAnchorElement | undefined {
  return links(root).find((a) => (a.textContent ?? "").includes(text));
}

function imgSrcs(root: ParentNode): string[] {
  return Array.from(root.querySelectorAll("img")).map((i) => i.getAttribute("src") ?? "");
}

describe("Home hero (redesign, screen 01)", { timeout: 30_000 }, () => {
  it("renders the exact English headline 'Turn your clothes into unique bags.'", async () => {
    const c = await renderHome();
    const headline = c.querySelector('[data-testid="hero-headline"]');
    expect(headline).not.toBeNull();
    expect((headline!.textContent ?? "").trim()).toBe("Turn your clothes into unique bags.");
  });

  it("the headline is styled bold, italic and white", async () => {
    const c = await renderHome();
    const headline = c.querySelector('[data-testid="hero-headline"]');
    expect(headline).not.toBeNull();
    const className = headline!.className;
    expect(className).toMatch(/italic/);
    expect(className).toMatch(/font-(bold|black|semibold|extrabold)/);
    expect(className).toMatch(/text-(white|ivoire)/);
  });

  it("has a lilac accent rule under/near the headline", async () => {
    const c = await renderHome();
    const accent = c.querySelector('[data-testid="hero-headline-accent"]');
    expect(accent).not.toBeNull();
    expect(accent!.className).toMatch(/lilas/);
  });

  it("renders an English subtitle below the headline", async () => {
    const c = await renderHome();
    const subtitle = c.querySelector('[data-testid="hero-subtitle"]');
    expect(subtitle).not.toBeNull();
    expect((subtitle!.textContent ?? "").trim()).toBe(
      "Premium, sustainable and personalized upcycled handbags.",
    );
  });

  it("renders the hero photo from getImage('hero') inside a large rounded card", async () => {
    const c = await renderHome();
    const card = c.querySelector('[data-testid="hero-card"]');
    expect(card).not.toBeNull();
    expect(imgSrcs(card!)).toContain(getImage("hero").src);
    expect(card!.className).toMatch(/rounded-/);
  });

  it("has a 'Shop the collection' CTA linking to /boutique", async () => {
    const c = await renderHome();
    const link = linkByText(c, "Shop the collection");
    expect(link).toBeDefined();
    expect(link!.getAttribute("href")).toBe("/boutique");
  });

  it("'Shop the collection' CTA uses the ivory style", async () => {
    const c = await renderHome();
    const link = linkByText(c, "Shop the collection");
    expect(link).toBeDefined();
    expect(link!.className).toMatch(/bg-(ivoire|white)/);
  });

  it("has a 'Create your bag' CTA linking to /personnaliser", async () => {
    const c = await renderHome();
    const link = linkByText(c, "Create your bag");
    expect(link).toBeDefined();
    expect(link!.getAttribute("href")).toBe("/personnaliser");
  });

  it("'Create your bag' CTA uses the lilac style", async () => {
    const c = await renderHome();
    const link = linkByText(c, "Create your bag");
    expect(link).toBeDefined();
    expect(link!.className).toMatch(/bg-lilas/);
  });

  it("renders a chrome/3D decorative star in the hero", async () => {
    const c = await renderHome();
    const star = c.querySelector('[data-testid="hero-star"]');
    expect(star).not.toBeNull();
  });

  it("renders the shared ReassuranceBar right below the hero", async () => {
    const c = await renderHome();
    const text = c.textContent ?? "";
    for (const label of ["Premium quality", "Made in the USA", "Tracked US shipping, $15"]) {
      expect(text).toContain(label);
    }
    const headlineIdx = text.indexOf("Turn your clothes into unique bags.");
    const reassuranceIdx = text.indexOf("Premium quality");
    expect(headlineIdx).toBeGreaterThanOrEqual(0);
    expect(reassuranceIdx).toBeGreaterThan(headlineIdx);
  });

  it("does not render any leftover French hero copy", async () => {
    const c = await renderHome();
    const text = c.textContent ?? "";
    expect(text).not.toContain("Des sacs uniques");
    expect(text).not.toContain("Découvrir la collection");
    expect(text).not.toContain("Personnaliser mon sac");
  });
});

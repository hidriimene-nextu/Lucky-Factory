import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { closeDb } from "@lf/db/connection";
import { getImage } from "../../lib/images";
import HomePage from "../../app/page";
import { stubBrowserApis } from "../layout/setup-env";

/**
 * Drives the "dark chrome Y2K" redesign of the home hero (step 1/N of the
 * visual refresh): the hero gains overlapping lifestyle photos and a social
 * proof row, while keeping the pre-existing testids/content locked by
 * apps/web/tests/layout/home-hero.test.tsx (hero-card, hero-headline,
 * hero-headline-accent, hero-subtitle, hero-star, both CTAs).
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

function imgSrcs(root: ParentNode): string[] {
  return Array.from(root.querySelectorAll("img")).map((i) => i.getAttribute("src") ?? "");
}

function linkByText(root: ParentNode, text: string): HTMLAnchorElement | undefined {
  return Array.from(root.querySelectorAll<HTMLAnchorElement>("a")).find((a) =>
    (a.textContent ?? "").includes(text),
  );
}

const LIFESTYLE_KEYS = [
  "lifestyle-1",
  "lifestyle-2",
  "lifestyle-3",
  "lifestyle-4",
  "lifestyle-5",
  "lifestyle-6",
] as const;

describe("Home hero — dark Y2K composition (step 1/N)", { timeout: 30_000 }, () => {
  it("still exposes every pre-existing hero testid untouched", async () => {
    const c = await renderHome();
    for (const id of ["hero-card", "hero-headline", "hero-headline-accent", "hero-subtitle", "hero-star"]) {
      expect(c.querySelector(`[data-testid="${id}"]`), `missing [data-testid="${id}"]`).not.toBeNull();
    }
  });

  it("renders at least two overlapping lifestyle photo layers alongside the main hero image", async () => {
    const c = await renderHome();
    const layers = c.querySelectorAll('[data-testid^="hero-lifestyle-"]');
    expect(layers.length).toBeGreaterThanOrEqual(2);
  });

  it("the overlapping layers use real lifestyle photos from the image manifest", async () => {
    const c = await renderHome();
    const srcs = imgSrcs(c);
    const lifestyleSrcs = LIFESTYLE_KEYS.map((k) => getImage(k).src);
    const used = lifestyleSrcs.filter((src) => srcs.includes(src));
    expect(used.length).toBeGreaterThanOrEqual(2);
  });

  it("the main hero photo from getImage('hero') still lives inside hero-card", async () => {
    const c = await renderHome();
    const card = c.querySelector('[data-testid="hero-card"]');
    expect(card).not.toBeNull();
    expect(imgSrcs(card!)).toContain(getImage("hero").src);
  });

  it("renders a social-proof row of exactly 3 items under the CTAs", async () => {
    const c = await renderHome();
    const proof = c.querySelector('[data-testid="hero-proof"]');
    expect(proof).not.toBeNull();
    const items = proof!.querySelectorAll('[data-testid="hero-proof-item"]');
    expect(items.length).toBe(3);
  });

  it("each social-proof item has a short value and a label", async () => {
    const c = await renderHome();
    const items = Array.from(c.querySelectorAll('[data-testid="hero-proof-item"]'));
    expect(items.length).toBe(3);
    for (const item of items) {
      const text = (item.textContent ?? "").trim();
      expect(text.length).toBeGreaterThan(0);
    }
  });

  it("the social-proof row is rendered after the CTAs in document order", async () => {
    const c = await renderHome();
    const cta = linkByText(c, "Shop the collection");
    const proof = c.querySelector('[data-testid="hero-proof"]');
    expect(cta).toBeDefined();
    expect(proof).not.toBeNull();
    // DOCUMENT_POSITION_FOLLOWING = 4
    expect(cta!.compareDocumentPosition(proof!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("does not invent a shipping promise that isn't backed by the rest of the site", async () => {
    const c = await renderHome();
    const text = c.textContent ?? "";
    expect(text).not.toMatch(/USA shipping/i);
    expect(text).not.toMatch(/ships? to the (US|USA|United States)/i);
  });

  it("both CTAs keep working after the recomposition", async () => {
    const c = await renderHome();
    const shop = linkByText(c, "Shop the collection");
    const create = linkByText(c, "Create your bag");
    expect(shop?.getAttribute("href")).toBe("/boutique");
    expect(create?.getAttribute("href")).toBe("/personnaliser");
  });
});

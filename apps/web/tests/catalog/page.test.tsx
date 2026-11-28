/**
 * Tests for the redesigned /boutique catalog listing page (mockup screen 02 "CATALOGUE").
 *
 * All copy is English. Prices are US dollars formatted en-US style ("$229.00").
 * Filters are driven by URL search params so the page is testable by
 * rendering with different `searchParams` and asserting the resulting
 * product list, sort order and checkbox states.
 *
 * Data-model assumption (for the implementation): since the current
 * `Product` schema has no `color` field, this suite mocks
 * `@lf/db/catalog#listProducts` directly with fixture products that carry
 * `color` alongside the existing fields. The page is expected to read that
 * field off each product (e.g. once the schema/DB are extended) to power the
 * Color filter group; Material and Price already exist today. There is no
 * Category filter: the bags share no category.
 */
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";
import type { Product } from "@lf/core/schemas";

type FixtureProduct = Product & { category: "signature" | "limited-edition" | "customizable"; color: string };

function product(p: {
  id: string;
  slug: string;
  name: string;
  price: number;
  material: Product["material"];
  category: FixtureProduct["category"];
  color: string;
  badges?: Product["badges"];
  createdAt: string;
}): FixtureProduct {
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    description: "",
    story: "",
    price: p.price,
    material: p.material,
    fabricId: `fabric-${p.id}`,
    bagModelId: "model-hobo",
    stock: 5,
    isUnique: false,
    badges: p.badges ?? [],
    imageKeys: ["placeholder"],
    createdAt: new Date(p.createdAt) as unknown as Date,
    category: p.category,
    color: p.color,
  };
}

// 8 fixtures: distinct prices (unambiguous sort order), distinct colors,
// 4 signature / 2 limited-edition / 2 customizable, 3 price buckets covered.
const FIXTURES: FixtureProduct[] = [
  product({
    id: "1",
    slug: "studded-bag-burgundy",
    name: "Studded Bag Burgundy",
    price: 22900,
    material: "simili-cuir",
    category: "signature",
    color: "burgundy",
    createdAt: "2024-01-05",
  }),
  product({
    id: "2",
    slug: "studded-bag-silver",
    name: "Studded Bag Silver",
    price: 20900,
    material: "simili-cuir",
    category: "signature",
    color: "silver",
    createdAt: "2024-01-04",
  }),
  product({
    id: "3",
    slug: "studded-bag-lilac",
    name: "Studded Bag Lilac",
    price: 24900,
    material: "simili-cuir",
    category: "limited-edition",
    color: "lilac",
    badges: ["edition-limitee"],
    createdAt: "2024-01-03",
  }),
  product({
    id: "4",
    slug: "denim-tote-indigo",
    name: "Denim Tote Indigo",
    price: 15900,
    material: "jean",
    category: "signature",
    color: "indigo",
    createdAt: "2024-01-02",
  }),
  product({
    id: "5",
    slug: "suede-clutch-cream",
    name: "Suede Clutch Cream",
    price: 32900,
    material: "daim",
    category: "customizable",
    color: "cream",
    badges: ["nouveaute"],
    createdAt: "2024-01-06",
  }),
  product({
    id: "6",
    slug: "tweed-shoulder-bag-grey",
    name: "Tweed Shoulder Bag Grey",
    price: 18900,
    material: "tweed",
    category: "customizable",
    color: "grey",
    badges: ["nouveaute"],
    createdAt: "2024-01-01",
  }),
  product({
    id: "7",
    slug: "velvet-mini-bag-blue",
    name: "Velvet Mini Bag Blue",
    price: 9900,
    material: "velours",
    category: "signature",
    color: "blue",
    createdAt: "2024-01-07",
  }),
  product({
    id: "8",
    slug: "linen-satchel-olive",
    name: "Linen Satchel Olive",
    price: 27900,
    material: "lin",
    category: "limited-edition",
    color: "olive",
    badges: ["edition-limitee"],
    createdAt: "2024-01-08",
  }),
];

vi.mock("@lf/db/catalog", () => ({
  listProducts: vi.fn(async () => FIXTURES),
}));

vi.mock("../../lib/images", () => ({
  getImage: (key: string) => ({ src: `/generated/${key}.webp`, alt: key, generated: true }),
}));

beforeAll(() => {
  if (!window.matchMedia) {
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
  }
  class IO {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
    root = null;
    rootMargin = "";
    thresholds = [];
  }
  vi.stubGlobal("IntersectionObserver", IO);
  window.IntersectionObserver = IO as unknown as typeof IntersectionObserver;
});

afterEach(() => {
  cleanup();
});

afterAll(() => {
  vi.unstubAllGlobals();
});

async function renderPage(params: Record<string, string> = {}) {
  const { default: Page } = await import("../../app/boutique/page");
  const ui = await Page({ searchParams: Promise.resolve(params) });
  return render(ui);
}

const text = (el: HTMLElement) => (el.textContent ?? "").replace(/\s+/g, " ").trim();

/** Product-card links rendered by ProductGrid/ProductCard: /boutique/<slug>. */
function cardSlugs(container: HTMLElement): string[] {
  return Array.from(container.querySelectorAll<HTMLAnchorElement>("a[href]"))
    .map((a) => a.getAttribute("href") ?? "")
    .filter((href) => /^\/boutique\/[^/?#]+$/.test(href))
    .map((href) => href.replace("/boutique/", ""));
}

/** Prices in DOM order, read off PriceTag's `data-price` (cents). */
function cardPricesInOrder(container: HTMLElement): number[] {
  return Array.from(container.querySelectorAll<HTMLElement>("[data-price]")).map((el) =>
    Number(el.getAttribute("data-price")),
  );
}

function checkbox(container: HTMLElement, name: string | RegExp): HTMLInputElement | undefined {
  return Array.from(container.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')).find((input) => {
    const label = input.closest("label") ?? input.parentElement;
    return label ? (typeof name === "string" ? text(label).includes(name) : name.test(text(label))) : false;
  });
}

describe("catalog page /boutique (redesign)", () => {
  it("renders an italic bold title 'Bags' and the total product count", async () => {
    const { container } = await renderPage();
    const heading = Array.from(container.querySelectorAll("h1")).find((h) => /bags/i.test(h.textContent ?? ""));
    expect(heading, "expected an <h1> containing 'Bags'").toBeDefined();
    const style = window.getComputedStyle(heading!);
    const isItalicBold =
      (style.fontStyle === "italic" || heading!.className.includes("italic")) &&
      (Number(style.fontWeight) >= 600 || /font-bold|font-semibold/.test(heading!.className));
    expect(isItalicBold, "title should be styled italic + bold").toBe(true);
    expect(text(container)).toMatch(/\b8 products\b/);
  });

  it("uses the singular 'product' when exactly one item matches", async () => {
    const { container } = await renderPage({ material: "jean" });
    expect(text(container)).toMatch(/\b1 product\b/);
    expect(text(container)).not.toMatch(/\b1 products\b/);
  });

  it("shows a 3-column product grid of ProductCard with US dollar prices (en-US)", async () => {
    const { container } = await renderPage();
    const grid = container.querySelector("ul, [role='list']");
    expect(grid, "expected a grid list of product cards").not.toBeNull();
    expect(grid!.className).toMatch(/grid-cols-3|md:grid-cols-3/);
    expect(cardSlugs(container)).toHaveLength(8);
    expect(text(container)).toMatch(/\$229\.00/);
    expect(text(container)).toMatch(/\$99\.00/);
  });

  describe("sort control", () => {
    it("exposes Newest / Price: low to high / Price: high to low and defaults to Newest order", async () => {
      const { container } = await renderPage();
      const sortLabel = Array.from(container.querySelectorAll("label, span, button")).find((el) =>
        /sort by/i.test(el.textContent ?? ""),
      );
      expect(sortLabel, "expected a 'Sort by' control").toBeDefined();
      expect(text(container)).toMatch(/newest/i);
      expect(text(container)).toMatch(/price:\s*low to high/i);
      expect(text(container)).toMatch(/price:\s*high to low/i);

      // Default = newest first (createdAt desc): 8,7,5,1,2,3,4,6
      expect(cardSlugs(container)).toEqual([
        "linen-satchel-olive",
        "velvet-mini-bag-blue",
        "suede-clutch-cream",
        "studded-bag-burgundy",
        "studded-bag-silver",
        "studded-bag-lilac",
        "denim-tote-indigo",
        "tweed-shoulder-bag-grey",
      ]);
    });

    it("sorts ascending by price with ?sort=price-asc", async () => {
      const { container } = await renderPage({ sort: "price-asc" });
      expect(cardPricesInOrder(container)).toEqual([9900, 15900, 18900, 20900, 22900, 24900, 27900, 32900]);
    });

    it("sorts descending by price with ?sort=price-desc", async () => {
      const { container } = await renderPage({ sort: "price-desc" });
      expect(cardPricesInOrder(container)).toEqual([32900, 27900, 24900, 22900, 20900, 18900, 15900, 9900]);
    });
  });

  it("renders no Category filter group: the bags share no category", async () => {
    const { container } = await renderPage();
    expect(text(container)).not.toMatch(/all bags/i);
    expect(checkbox(container, /signature/i)).toBeUndefined();
    expect(checkbox(container, /limited edition/i)).toBeUndefined();
    expect(checkbox(container, /customizable/i)).toBeUndefined();
  });

  describe("material filter", () => {
    it("lists each material present with its English label and count", async () => {
      const { container } = await renderPage();
      expect(text(container)).toMatch(/faux leather\s*\(?3\)?/i);
      expect(text(container)).toMatch(/denim\s*\(?1\)?/i);
    });

    it("filters by ?material=jean and checks the Denim checkbox", async () => {
      const { container } = await renderPage({ material: "jean" });
      expect(cardSlugs(container)).toEqual(["denim-tote-indigo"]);
      expect(checkbox(container, /denim/i)?.checked).toBe(true);
    });
  });

  describe("color filter", () => {
    it("lists each distinct color with a count of 1", async () => {
      const { container } = await renderPage();
      expect(text(container)).toMatch(/burgundy\s*\(?1\)?/i);
      expect(text(container)).toMatch(/indigo\s*\(?1\)?/i);
    });

    it("filters by ?color=olive", async () => {
      const { container } = await renderPage({ color: "olive" });
      expect(cardSlugs(container)).toEqual(["linen-satchel-olive"]);
      expect(checkbox(container, /olive/i)?.checked).toBe(true);
    });
  });

  describe("price filter (tiers start at the $250 brand minimum)", () => {
    it("offers no tier below $250", async () => {
      const { container } = await renderPage();
      expect(text(container)).not.toMatch(/under \$100|\$100 – \$200/i);
      expect(checkbox(container, /\$250 – \$299/)).toBeDefined();
      expect(checkbox(container, /\$300 – \$399/)).toBeDefined();
    });

    it("filters to the $300–$399 tier via ?price=300-400", async () => {
      const { container } = await renderPage({ price: "300-400" });
      expect(cardSlugs(container)).toEqual(["suede-clutch-cream"]);
      expect(checkbox(container, /\$300 – \$399/)?.checked).toBe(true);
    });

    it("ignores legacy price params such as ?price=under-100", async () => {
      const { container } = await renderPage({ price: "under-100" });
      expect(cardSlugs(container)).toHaveLength(8);
    });
  });

  describe("availability filter", () => {
    it("filters new arrivals via ?availability=new", async () => {
      const { container } = await renderPage({ availability: "new" });
      expect(new Set(cardSlugs(container))).toEqual(new Set(["suede-clutch-cream", "tweed-shoulder-bag-grey"]));
    });
  });

  describe("contextual filters", () => {
    it("counts options against the other active filters and hides dead ends", async () => {
      const { container } = await renderPage({ material: "simili-cuir" });
      // 3 faux-leather bags: their 3 colours are offered, other colours are hidden.
      expect(text(container)).toMatch(/burgundy\s*\(1\)/i);
      expect(text(container)).not.toMatch(/olive\s*\(/i);
    });

    it("clicking an active option turns it off", async () => {
      const { container } = await renderPage({ material: "jean" });
      const denim = checkbox(container, /denim/i)!;
      expect(denim.closest("a")?.getAttribute("href")).toBe("/boutique");
    });

    it("shows removable chips for active filters", async () => {
      const { container } = await renderPage({ material: "jean", sort: "price-asc" });
      const chip = container.querySelector('a[aria-label="Remove filter Denim"]');
      expect(chip?.getAttribute("href")).toBe("/boutique?sort=price-asc");
    });
  });

  describe("combined filters via searchParams", () => {
    it("intersects material and color filters", async () => {
      const { container } = await renderPage({ material: "simili-cuir", color: "burgundy" });
      expect(new Set(cardSlugs(container))).toEqual(new Set(["studded-bag-burgundy"]));
      expect(text(container)).toMatch(/\b1 product\b/);
    });

    it("shows an empty state with a clear-filters link when nothing matches", async () => {
      const { container } = await renderPage({ material: "lin", color: "burgundy" });
      expect(cardSlugs(container)).toHaveLength(0);
      expect(text(container)).toMatch(/no products|no results/i);
      const clearLink = Array.from(container.querySelectorAll("a[href='/boutique']"));
      expect(clearLink.length).toBeGreaterThan(0);
    });
  });
});

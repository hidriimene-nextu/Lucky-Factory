/**
 * Pure helpers for filtering, sorting and faceting the /boutique catalog.
 * Kept free of React so they're trivial to unit-reason about from the page.
 *
 * Filter logic (one-of-a-kind, handmade bags from $250):
 * - **Style** (bag model: Hobo, Baguette…), **Material** and **Color**: what
 *   people actually choose a bag by.
 * - **Price**: tiers that start at the brand's $250 floor ($250–$299,
 *   $300–$399, $400+). The group only appears when the collection actually
 *   spans at least two tiers — otherwise "Sort by price" is enough.
 * - **Availability**: "In stock" (each piece is unique, many sell out) and
 *   "New arrivals".
 * - Counts are **contextual**: each option shows how many bags you'd get with
 *   the other active filters, options leading to zero results are hidden, and
 *   clicking an active option turns it off.
 */
import type { Material } from "@lf/core/schemas";
import { MATERIAL_LABELS } from "@lf/ui/product/format";
import type { CatalogProduct } from "./viewModel";

export const SORTS = ["newest", "price-asc", "price-desc"] as const;
export type Sort = (typeof SORTS)[number];

export const SORT_LABELS: Record<Sort, string> = {
  newest: "Newest",
  "price-asc": "Price: low to high",
  "price-desc": "Price: high to low",
};

/** Price tiers, starting at the brand's minimum price ($250). */
export const PRICE_BUCKETS = ["250-300", "300-400", "400-plus"] as const;
export type PriceBucket = (typeof PRICE_BUCKETS)[number];

export const PRICE_BUCKET_LABELS: Record<PriceBucket, string> = {
  "250-300": "$250 – $299",
  "300-400": "$300 – $399",
  "400-plus": "$400 and over",
};

export const AVAILABILITY = ["in-stock", "new"] as const;
export type Availability = (typeof AVAILABILITY)[number];

export const AVAILABILITY_LABELS: Record<Availability, string> = {
  "in-stock": "In stock",
  new: "New arrivals",
};

/** Catalog query state, parsed from the page's `searchParams`. */
export interface CatalogQuery {
  sort: Sort;
  style?: string;
  material?: Material;
  color?: string;
  price?: PriceBucket;
  availability?: Availability;
}

/** Filter keys (also the URL parameter names). */
export type FilterKey = "style" | "material" | "color" | "price" | "availability";
export const FILTER_KEYS: readonly FilterKey[] = ["style", "material", "color", "price", "availability"];

function oneOf<T extends string>(list: readonly T[], value: string | undefined): T | undefined {
  return (list as readonly string[]).includes(value ?? "") ? (value as T) : undefined;
}

/** Parses raw `searchParams` (string|string[]|undefined values) into a {@link CatalogQuery}. */
export function parseCatalogQuery(
  searchParams: Record<string, string | string[] | undefined>,
  knownMaterials: readonly Material[],
): CatalogQuery {
  const get = (key: string): string | undefined => {
    const v = searchParams[key];
    return Array.isArray(v) ? v[0] : v;
  };
  return {
    sort: oneOf(SORTS, get("sort")) ?? "newest",
    style: get("style") || undefined,
    material: oneOf(knownMaterials, get("material")),
    color: get("color") || undefined,
    price: oneOf(PRICE_BUCKETS, get("price")),
    availability: oneOf(AVAILABILITY, get("availability")),
  };
}

/** Returns whether a product's price (in cents) falls in the given tier. */
export function priceInBucket(cents: number, bucket: PriceBucket): boolean {
  switch (bucket) {
    case "250-300":
      return cents >= 25000 && cents < 30000;
    case "300-400":
      return cents >= 30000 && cents < 40000;
    case "400-plus":
      return cents >= 40000;
  }
}

function matchesAvailability(p: CatalogProduct, a: Availability): boolean {
  return a === "in-stock" ? p.stock > 0 : p.badges.includes("nouveaute");
}

/** Does the product pass every active filter, except the ones listed in `ignore`? */
function matches(p: CatalogProduct, query: CatalogQuery, ignore?: FilterKey): boolean {
  if (ignore !== "style" && query.style && p.style !== query.style) return false;
  if (ignore !== "material" && query.material && p.material !== query.material) return false;
  if (ignore !== "color" && query.color && p.color !== query.color) return false;
  if (ignore !== "price" && query.price && !priceInBucket(p.price, query.price)) return false;
  if (ignore !== "availability" && query.availability && !matchesAvailability(p, query.availability)) return false;
  return true;
}

/** Applies every active filter. */
export function filterProducts(products: readonly CatalogProduct[], query: CatalogQuery): CatalogProduct[] {
  return products.filter((p) => matches(p, query));
}

/** Sorts a (already filtered) product list per the requested sort order. */
export function sortProducts(products: readonly CatalogProduct[], sort: Sort): CatalogProduct[] {
  const copy = [...products];
  switch (sort) {
    case "price-asc":
      return copy.sort((a, b) => a.price - b.price);
    case "price-desc":
      return copy.sort((a, b) => b.price - a.price);
    case "newest":
    default:
      return copy.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }
}

export interface FacetCount<T extends string> {
  value: T;
  label: string;
  /** Bags you'd get by picking this option, given the other active filters. */
  count: number;
}

/** All facets of the sidebar, already contextual. */
export interface CatalogFacets {
  styles: FacetCount<string>[];
  materials: FacetCount<Material>[];
  colors: FacetCount<string>[];
  prices: FacetCount<PriceBucket>[];
  availability: FacetCount<Availability>[];
}

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Counts distinct values of `pick` among products matching the other filters. */
function countBy<T extends string>(
  all: readonly CatalogProduct[],
  query: CatalogQuery,
  key: FilterKey,
  pick: (p: CatalogProduct) => T | undefined,
  label: (v: T, p: CatalogProduct) => string,
): FacetCount<T>[] {
  const seen = new Map<T, { label: string; count: number }>();
  // Every value present in the full catalogue is listed (count 0 if excluded by other filters).
  for (const p of all) {
    const v = pick(p);
    if (v && !seen.has(v)) seen.set(v, { label: label(v, p), count: 0 });
  }
  for (const p of all) {
    const v = pick(p);
    if (v && matches(p, query, key)) seen.get(v)!.count++;
  }
  return Array.from(seen.entries())
    .map(([value, { label: l, count }]) => ({ value, label: l, count }))
    .sort((a, b) => a.label.localeCompare(b.label));
}

/** Builds every facet (contextual counts) for the sidebar. */
export function buildFacets(all: readonly CatalogProduct[], query: CatalogQuery): CatalogFacets {
  const prices = PRICE_BUCKETS.map((bucket) => ({
    value: bucket,
    label: PRICE_BUCKET_LABELS[bucket],
    count: all.filter((p) => priceInBucket(p.price, bucket) && matches(p, query, "price")).length,
  }));
  const tiersInCatalog = PRICE_BUCKETS.filter((b) => all.some((p) => priceInBucket(p.price, b))).length;
  return {
    styles: countBy(all, query, "style", (p) => p.style || undefined, (_v, p) => p.styleLabel || _v),
    materials: countBy(all, query, "material", (p) => p.material, (v) => MATERIAL_LABELS[v]),
    colors: countBy(all, query, "color", (p) => p.color || undefined, (v) => capitalize(v)),
    // Only worth showing when the collection spans at least two price tiers.
    prices: tiersInCatalog >= 2 ? prices : [],
    availability: AVAILABILITY.map((a) => ({
      value: a,
      label: AVAILABILITY_LABELS[a],
      count: all.filter((p) => matchesAvailability(p, a) && matches(p, query, "availability")).length,
    })),
  };
}

/** Human labels of the active filters, for the removable chips above the grid. */
export function activeFilters(query: CatalogQuery, facets: CatalogFacets): Array<{ key: FilterKey; label: string }> {
  const out: Array<{ key: FilterKey; label: string }> = [];
  const find = (list: FacetCount<string>[], v?: string) => list.find((f) => f.value === v)?.label ?? v;
  if (query.style) out.push({ key: "style", label: find(facets.styles, query.style)! });
  if (query.material) out.push({ key: "material", label: MATERIAL_LABELS[query.material] });
  if (query.color) out.push({ key: "color", label: capitalize(query.color) });
  if (query.price) out.push({ key: "price", label: PRICE_BUCKET_LABELS[query.price] });
  if (query.availability) out.push({ key: "availability", label: AVAILABILITY_LABELS[query.availability] });
  return out;
}

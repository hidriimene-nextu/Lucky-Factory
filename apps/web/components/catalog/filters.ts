/**
 * Pure helpers for filtering, sorting and faceting the /boutique catalog.
 * Kept free of React so they're trivial to unit-reason about from the page.
 */
import type { Material } from "@lf/core/schemas";
import { MATERIAL_LABELS } from "@lf/ui/product/format";
import { CATALOG_CATEGORIES, CATEGORY_LABELS, type CatalogCategory, type CatalogProduct } from "./viewModel";

export const SORTS = ["newest", "price-asc", "price-desc"] as const;
export type Sort = (typeof SORTS)[number];

export const SORT_LABELS: Record<Sort, string> = {
  newest: "Newest",
  "price-asc": "Price: low to high",
  "price-desc": "Price: high to low",
};

export const PRICE_BUCKETS = ["under-100", "100-200", "200-300", "over-300"] as const;
export type PriceBucket = (typeof PRICE_BUCKETS)[number];

export const PRICE_BUCKET_LABELS: Record<PriceBucket, string> = {
  "under-100": "Under €100",
  "100-200": "€100 – €200",
  "200-300": "€200 – €300",
  "over-300": "Over €300",
};

/** Catalog query state, parsed from the page's `searchParams`. */
export interface CatalogQuery {
  sort: Sort;
  category?: CatalogCategory;
  material?: Material;
  color?: string;
  price?: PriceBucket;
}

function parseSort(value: string | undefined): Sort {
  return (SORTS as readonly string[]).includes(value ?? "") ? (value as Sort) : "newest";
}

function parseCategory(value: string | undefined): CatalogCategory | undefined {
  return (CATALOG_CATEGORIES as readonly string[]).includes(value ?? "") ? (value as CatalogCategory) : undefined;
}

function parsePriceBucket(value: string | undefined): PriceBucket | undefined {
  return (PRICE_BUCKETS as readonly string[]).includes(value ?? "") ? (value as PriceBucket) : undefined;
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
  const materialRaw = get("material");
  const material = knownMaterials.includes(materialRaw as Material) ? (materialRaw as Material) : undefined;
  return {
    sort: parseSort(get("sort")),
    category: parseCategory(get("category")),
    material,
    color: get("color") || undefined,
    price: parsePriceBucket(get("price")),
  };
}

/** Returns whether a product's price (in cents) falls in the given bucket. */
export function priceInBucket(cents: number, bucket: PriceBucket): boolean {
  switch (bucket) {
    case "under-100":
      return cents < 10000;
    case "100-200":
      return cents >= 10000 && cents < 20000;
    case "200-300":
      return cents >= 20000 && cents < 30000;
    case "over-300":
      return cents >= 30000;
  }
}

/** Applies category/material/color/price filters. */
export function filterProducts(products: readonly CatalogProduct[], query: CatalogQuery): CatalogProduct[] {
  return products.filter((p) => {
    if (query.category && p.category !== query.category) return false;
    if (query.material && p.material !== query.material) return false;
    if (query.color && p.color !== query.color) return false;
    if (query.price && !priceInBucket(p.price, query.price)) return false;
    return true;
  });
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
  count: number;
}

/** Builds category facet counts (always over the full, unfiltered list). */
export function categoryFacets(all: readonly CatalogProduct[]): FacetCount<CatalogCategory>[] {
  return CATALOG_CATEGORIES.map((category) => ({
    value: category,
    label: CATEGORY_LABELS[category],
    count: all.filter((p) => p.category === category).length,
  }));
}

/** Builds material facet counts for materials actually present (full, unfiltered list). */
export function materialFacets(all: readonly CatalogProduct[]): FacetCount<Material>[] {
  const present = new Map<Material, number>();
  for (const p of all) present.set(p.material, (present.get(p.material) ?? 0) + 1);
  return Array.from(present.entries()).map(([material, count]) => ({
    value: material,
    label: MATERIAL_LABELS[material],
    count,
  }));
}

/** Builds price bucket facet counts (full, unfiltered list). */
export function priceFacets(all: readonly CatalogProduct[]): FacetCount<PriceBucket>[] {
  return PRICE_BUCKETS.map((bucket) => ({
    value: bucket,
    label: PRICE_BUCKET_LABELS[bucket],
    count: all.filter((p) => priceInBucket(p.price, bucket)).length,
  }));
}

/** Builds color facet counts for colors actually present (full, unfiltered list). */
export function colorFacets(all: readonly CatalogProduct[]): FacetCount<string>[] {
  const present = new Map<string, number>();
  for (const p of all) present.set(p.color, (present.get(p.color) ?? 0) + 1);
  return Array.from(present.entries()).map(([color, count]) => ({
    value: color,
    label: color.charAt(0).toUpperCase() + color.slice(1),
    count,
  }));
}

/**
 * View-model adapter for the /boutique catalog page.
 *
 * The real `Product` schema (packages/core/src/schemas.ts) has no `category`
 * or `color` field: color lives on the related `Fabric` (via
 * `product.fabricId` -> `Fabric.color`), and there is no category concept
 * anywhere in the schema. The locked test suite
 * (apps/web/tests/catalog/page.test.tsx) mocks `listProducts` with fixture
 * products that already carry `category`/`color` for convenience.
 *
 * `toCatalogViewModel` bridges both worlds: if the product already carries
 * `category`/`color` (as the test fixtures do) they are passed through
 * unchanged; otherwise they are derived from the product's own fields so the
 * page keeps working against real production data once it is wired to the
 * database.
 */
import type { Fabric, Product } from "@lf/core/schemas";

export const CATALOG_CATEGORIES = ["signature", "limited-edition", "customizable"] as const;
export type CatalogCategory = (typeof CATALOG_CATEGORIES)[number];

export const CATEGORY_LABELS: Record<CatalogCategory, string> = {
  signature: "Signature",
  "limited-edition": "Limited edition",
  customizable: "Customizable",
};

export interface CatalogProduct extends Product {
  category: CatalogCategory;
  color: string;
  /** Bag style (model slug, e.g. "lucky-hobo"); "" when unknown. */
  style: string;
  /** Display name of the style (e.g. "Hobo"). */
  styleLabel: string;
}

/** Minimal bag-model info used to label the Style filter. */
export interface StyleInfo {
  slug: string;
  name: string;
}

/** Shopper-facing style names for each bag model (what the bag *is*, not the fabric). */
const STYLE_LABELS: Record<string, string> = {
  "lucky-denim": "Crossbody",
  "lucky-hobo": "Hobo",
  "lucky-baguette": "Baguette",
  "lucky-tote": "Tote",
};

/** Style label of a model: known mapping, else its name without the "Lucky" prefix. */
export function styleLabelFor(model: StyleInfo): string {
  return STYLE_LABELS[model.slug] ?? (model.name.replace(/^Lucky\s+/i, "").trim() || model.name);
}

/**
 * Derives the catalog category for a product that does not already carry one.
 *
 * Mapping (documented here since there is no `category` field in the
 * schema to anchor it to):
 *  1. A product whose `badges` include `"edition-limitee"` is "Limited
 *     edition" - this mirrors the existing badge used across the app
 *     (see `BADGES` in packages/core/src/schemas.ts and `ProductCard`'s
 *     `BADGE_LABELS`) to flag limited runs.
 *  2. Everything else falls back to "Signature", the default catalog range.
 *
 * Note: `isUnique` is NOT used here, even though it looks tempting — every
 * seeded catalog `Product` has `isUnique: true` (each upcycled bag is a
 * one-off by nature), so mapping it to "Customizable" would misclassify the
 * entire catalog and leave "Signature" permanently empty. "Customizable" is
 * reserved for the separate /personnaliser (AI Studio) flow, which doesn't
 * produce catalog `Product` rows at all, so this bucket is expected to be
 * empty for ordinary catalog browsing today.
 */
function deriveCategory(product: Product): CatalogCategory {
  if (product.badges.includes("edition-limitee")) return "limited-edition";
  return "signature";
}

/** Derives a product's display color by looking up its Fabric. */
function deriveColor(product: Product, fabricsById: ReadonlyMap<string, Fabric>): string {
  return fabricsById.get(product.fabricId)?.color ?? "";
}

/**
 * Builds the view-model used by the catalog page/components.
 *
 * Accepts whatever `listProducts` returns: if the product already has
 * `category`/`color` (the locked test's fixtures), those are used as-is;
 * otherwise they are computed from the product's own fields (real DB data).
 */
export function toCatalogViewModel(
  product: Product | CatalogProduct,
  fabricsById: ReadonlyMap<string, Fabric>,
  modelsById: ReadonlyMap<string, StyleInfo> = new Map(),
): CatalogProduct {
  const withExtras = product as Partial<CatalogProduct>;
  const category = withExtras.category ?? deriveCategory(product);
  const color = withExtras.color ?? deriveColor(product, fabricsById);
  const model = modelsById.get(product.bagModelId);
  const style = withExtras.style ?? model?.slug ?? "";
  const styleLabel = withExtras.styleLabel ?? (model ? styleLabelFor(model) : "");
  return { ...product, category, color, style, styleLabel };
}

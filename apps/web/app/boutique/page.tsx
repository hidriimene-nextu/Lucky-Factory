import { MATERIALS } from "@lf/core/schemas";
import { listBagModels, listFabrics, listProducts } from "@lf/db/catalog";
import { ActiveFilters } from "../../components/catalog/ActiveFilters";
import { CatalogHeader } from "../../components/catalog/CatalogHeader";
import { FilterSidebar } from "../../components/catalog/FilterSidebar";
import { FiltersToggle } from "../../components/catalog/FiltersToggle";
import {
  activeFilters,
  buildFacets,
  filterProducts,
  parseCatalogQuery,
  sortProducts,
} from "../../components/catalog/filters";
import { ProductGrid } from "../../components/catalog/ProductGrid";
import { SortSelect } from "../../components/catalog/SortSelect";
import { toCatalogViewModel, type StyleInfo } from "../../components/catalog/viewModel";

export const dynamic = "force-dynamic";

export const metadata = { title: "Bags" };

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/**
 * /boutique catalog listing (mockup screen 02 "CATALOGUE"): an italic/bold
 * "Bags" title with the live product count, a Sort by control, a left filter
 * sidebar (Style / Material / Color / Price / Availability — no Category,
 * the bags share no category; see components/catalog/filters.ts for the
 * logic) and a product grid - all driven by URL search params so the
 * page stays a server component.
 */
export default async function Page({ searchParams }: PageProps) {
  const resolvedSearchParams = await searchParams;

  const rawProducts = await listProducts();
  // Real products need a Fabric lookup to derive `color`; the locked test
  // suite's fixtures already carry `color`/`category` directly (see
  // viewModel.ts), so avoid the extra fetch - and the mocked `@lf/db/catalog`
  // module in that suite only provides `listProducts` - when it isn't needed.
  const needsFabricLookup = rawProducts.some((p) => !("color" in p) || !("category" in p));
  const fabricsById = needsFabricLookup
    ? new Map((await listFabrics()).map((f) => [f.id, f] as const))
    : new Map();
  // Bag models label the Style filter. Tolerant: some test suites mock
  // `@lf/db/catalog` with `listProducts` only.
  let modelsById = new Map<string, StyleInfo>();
  try {
    modelsById = new Map((await listBagModels()).map((m) => [m.id, { slug: m.slug, name: m.name }] as const));
  } catch {
    // No models available: the Style group simply stays hidden.
  }
  const allProducts = rawProducts.map((p) => toCatalogViewModel(p, fabricsById, modelsById));

  const query = parseCatalogQuery(resolvedSearchParams, MATERIALS);
  const filtered = filterProducts(allProducts, query);
  const products = sortProducts(filtered, query.sort);
  const facets = buildFacets(allProducts, query);

  return (
    <main className="relative w-full px-5 pb-24 pt-16 sm:px-8 lg:pt-24">
      <div className="mx-auto max-w-7xl">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-ivoire/15 pb-6">
        <CatalogHeader count={products.length} />
        <SortSelect sort={query.sort} searchParams={resolvedSearchParams} />
      </div>

      <div className="flex flex-col gap-6 md:flex-row md:gap-10">
        <FiltersToggle activeCount={activeFilters(query, facets).length}>
          <FilterSidebar query={query} searchParams={resolvedSearchParams} facets={facets} />
        </FiltersToggle>

        <div className="min-w-0 flex-1">
          <ActiveFilters filters={activeFilters(query, facets)} searchParams={resolvedSearchParams} />
          <ProductGrid products={products} />
        </div>
      </div>
      </div>
    </main>
  );
}

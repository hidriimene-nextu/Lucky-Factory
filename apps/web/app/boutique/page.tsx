import { MATERIALS } from "@lf/core/schemas";
import { listFabrics, listProducts } from "@lf/db/catalog";
import { CatalogHeader } from "../../components/catalog/CatalogHeader";
import { FilterSidebar } from "../../components/catalog/FilterSidebar";
import {
  categoryFacets,
  filterProducts,
  materialFacets,
  parseCatalogQuery,
  colorFacets,
  priceFacets,
  sortProducts,
} from "../../components/catalog/filters";
import { ProductGrid } from "../../components/catalog/ProductGrid";
import { SortSelect } from "../../components/catalog/SortSelect";
import { toCatalogViewModel } from "../../components/catalog/viewModel";

export const dynamic = "force-dynamic";

export const metadata = { title: "Bags" };

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/**
 * /boutique catalog listing (mockup screen 02 "CATALOGUE"): an italic/bold
 * "Bags" title with the live product count, a Sort by control, a left filter
 * sidebar (Category / Material / Color / Price) and a product grid - all
 * driven by URL search params so the page stays a server component.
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
  const allProducts = rawProducts.map((p) => toCatalogViewModel(p, fabricsById));

  const query = parseCatalogQuery(resolvedSearchParams, MATERIALS);
  const filtered = filterProducts(allProducts, query);
  const products = sortProducts(filtered, query.sort);

  return (
    <main className="theme-dark relative -mt-[76px] w-full px-5 pb-24 pt-[calc(76px+4rem)] sm:px-8 lg:pt-[calc(76px+6rem)]">
      <div className="ambient-glow" aria-hidden="true">
        <span />
        <span />
      </div>
      <div className="mx-auto max-w-7xl">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-ivoire/15 pb-6">
        <CatalogHeader count={products.length} />
        <SortSelect sort={query.sort} searchParams={resolvedSearchParams} />
      </div>

      <div className="flex flex-col gap-10 md:flex-row">
        <FilterSidebar
          query={query}
          searchParams={resolvedSearchParams}
          totalCount={allProducts.length}
          categories={categoryFacets(allProducts)}
          materials={materialFacets(allProducts)}
          colors={colorFacets(allProducts)}
          prices={priceFacets(allProducts)}
        />

        <div className="min-w-0 flex-1">
          <ProductGrid products={products} />
        </div>
      </div>
      </div>
    </main>
  );
}

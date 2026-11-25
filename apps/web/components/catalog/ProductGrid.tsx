import { Reveal } from "@lf/ui/motion/Reveal";
import { ProductCard } from "@lf/ui/product/ProductCard";
import { getImage } from "../../lib/images";
import type { CatalogProduct } from "./viewModel";

export interface ProductGridProps {
  products: readonly CatalogProduct[];
}

/** Grid of product cards (2 columns mobile, 3 desktop) with a staggered reveal. */
export function ProductGrid({ products }: ProductGridProps) {
  if (products.length === 0) {
    return (
      <div className="flex flex-col items-center gap-5 rounded-3xl border border-ivoire/15 bg-ivoire/[0.055] px-6 py-16 text-center backdrop-blur-sm">
        <p className="font-display text-2xl text-ivoire">No products match these filters right now.</p>
        <p className="max-w-md text-sm text-ivoire/70">
          Our bags are made in small batches: check back soon or browse the rest of the collection.
        </p>
        <a
          href="/boutique"
          className="inline-flex items-center rounded-full bg-lilas-deep px-6 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-ivoire transition-opacity hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lilas"
        >
          Clear filters
        </a>
      </div>
    );
  }

  return (
    <ul className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3">
      {products.map((product, i) => (
        <Reveal as="li" key={product.id} delay={Math.min(i % 8, 7) * 0.06}>
          <ProductCard product={product} imageSrc={getImage(product.slug).src} />
        </Reveal>
      ))}
    </ul>
  );
}

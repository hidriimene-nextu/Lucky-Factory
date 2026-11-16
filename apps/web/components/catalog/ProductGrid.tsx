import type { Product } from "@lf/core/schemas";
import { Reveal } from "@lf/ui/motion/Reveal";
import { ProductCard } from "@lf/ui/product/ProductCard";
import { getImage } from "../../lib/images";

export interface ProductGridProps {
  products: readonly Product[];
}

/** Grille de cartes produits (2 colonnes mobile, 3 à 4 desktop) avec apparition décalée. */
export function ProductGrid({ products }: ProductGridProps) {
  if (products.length === 0) {
    return (
      <div className="flex flex-col items-center gap-5 rounded-3xl border border-argent/40 bg-ivoire px-6 py-16 text-center">
        <p className="font-display text-2xl text-denim">Aucune pièce ne correspond à cette matière pour le moment.</p>
        <p className="max-w-md text-sm text-denim/70">
          Nos sacs sont fabriqués en petites séries : revenez bientôt ou découvrez le reste de la collection.
        </p>
        <a
          href="/boutique"
          className="inline-flex items-center rounded-full bg-denim px-6 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-ivoire transition-opacity hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-denim"
        >
          Voir toute la collection
        </a>
      </div>
    );
  }

  return (
    <ul className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 xl:grid-cols-4">
      {products.map((product, i) => (
        <Reveal as="li" key={product.id} delay={Math.min(i % 8, 7) * 0.06}>
          <ProductCard product={product} imageSrc={getImage(product.slug).src} />
        </Reveal>
      ))}
    </ul>
  );
}

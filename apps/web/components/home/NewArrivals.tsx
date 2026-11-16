import type { Product } from "@lf/core/schemas";
import { Button } from "@lf/ui/components/Button";
import { Reveal } from "@lf/ui/motion/Reveal";
import { ProductCard } from "@lf/ui/product/ProductCard";
import { getImage } from "../../lib/images";

/** Section « Nouveautés » : les quatre dernières pièces arrivées. */
export function NewArrivals({ products }: { products: Product[] }) {
  return (
    <section aria-labelledby="nouveautes-title" className="mx-auto max-w-7xl px-5 py-20 md:py-28">
      <div className="mb-10 flex flex-col gap-4 md:mb-14 md:flex-row md:items-end md:justify-between">
        <div className="flex flex-col gap-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-lilas-deep">Fraîchement cousus</p>
          <h2 id="nouveautes-title" className="font-display text-4xl tracking-tight text-denim md:text-5xl">
            Nouveautés
          </h2>
        </div>
        <Button href="/boutique" variant="ghost" className="self-start md:self-auto">
          Voir toute la boutique
        </Button>
      </div>
      <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {products.map((product, i) => (
          <Reveal as="li" key={product.id} delay={i * 0.08}>
            <ProductCard product={product} imageSrc={getImage(product.slug).src} />
          </Reveal>
        ))}
      </ul>
    </section>
  );
}

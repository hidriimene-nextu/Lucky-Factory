import type { Product } from "@lf/core/schemas";
import { Badge } from "../components/Badge";
import { cx } from "../components/cx";
import { TiltCard } from "../motion/TiltCard";
import { MATERIAL_LABELS } from "./format";
import { PriceTag } from "./PriceTag";

export interface ProductCardProps {
  product: Product;
  /** Lien personnalisé (par défaut /boutique/<slug>). */
  href?: string;
  /** Image personnalisée (par défaut /generated/<premier imageKey>.webp). */
  imageSrc?: string;
  className?: string;
}

/** Carte produit premium : fond ivoire, image 4/5 avec léger zoom au survol. */
export function ProductCard({ product, href, imageSrc, className }: ProductCardProps) {
  const link = href ?? `/boutique/${product.slug}`;
  const firstKey = product.imageKeys[0];
  const src = imageSrc ?? (firstKey ? `/generated/${firstKey}.webp` : undefined);
  const soldOut = product.stock <= 0;

  return (
    <TiltCard className={cx("rounded-3xl", className)}>
      <a
        href={link}
        data-soldout={soldOut ? "true" : undefined}
        className="group block overflow-hidden rounded-3xl border border-argent/40 bg-ivoire shadow-card transition-shadow duration-300 hover:shadow-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-denim"
      >
        <div className="relative aspect-[4/5] overflow-hidden bg-argent/20">
          {src && (
            <img
              src={src}
              alt={`${product.name} — sac upcyclé Lucky Factory`}
              loading="lazy"
              className={cx(
                "h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105",
                soldOut && "opacity-60 grayscale",
              )}
            />
          )}
          {/* Badges et mentions en surimpression sur l'image */}
          <div className="absolute left-3 top-3 flex flex-wrap gap-2">
            {product.badges.map((b) => (
              <Badge key={b} kind={b} />
            ))}
          </div>
          {soldOut && (
            <span className="absolute right-3 top-3 rounded-full bg-denim px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-ivoire">
              Épuisé
            </span>
          )}
        </div>
        <div className="flex flex-col gap-1 p-5">
          <span className="text-[11px] uppercase tracking-[0.2em] text-lilas-deep">
            {MATERIAL_LABELS[product.material]}
            {product.isUnique && <span> · Pièce unique</span>}
          </span>
          <h3 className="font-display text-xl leading-tight text-denim">{product.name}</h3>
          <PriceTag cents={product.price} className="mt-1" />
        </div>
      </a>
    </TiltCard>
  );
}

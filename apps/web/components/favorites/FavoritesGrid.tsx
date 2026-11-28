"use client";

import type { Product } from "@lf/core/schemas";
import { useFavorites } from "@lf/ui/favorites/use-favorites";
import { ProductCard } from "@lf/ui/product/ProductCard";

export interface FavoriteCandidate {
  product: Product;
  imageSrc: string;
}

export interface FavoritesGridProps {
  /** Tout le catalogue (petit) : filtré côté client par les slugs favoris. */
  candidates: readonly FavoriteCandidate[];
  /** Le visiteur est-il connecté ? (message d'incitation sinon). */
  signedIn: boolean;
}

/** Grille des sacs favoris (ordre : ajout le plus récent d'abord). */
export function FavoritesGrid({ candidates, signedIn }: FavoritesGridProps) {
  const { slugs, ready } = useFavorites();
  const bySlug = new Map(candidates.map((c) => [c.product.slug, c]));
  const items = slugs.map((s) => bySlug.get(s)).filter((c): c is FavoriteCandidate => Boolean(c));

  if (!ready) {
    return (
      <ul className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3" aria-busy="true">
        {[0, 1, 2].map((i) => (
          <li key={i} className="aspect-[1/1.3] animate-pulse rounded-[20px] bg-ivoire/[0.06]" />
        ))}
      </ul>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {!signedIn && items.length > 0 && (
        <p className="rounded-2xl border border-lilas/30 bg-lilas/10 px-5 py-3 text-sm text-ivoire/85">
          Your favourites are saved on this device.{" "}
          <a href="/connexion?next=/favoris" className="font-semibold text-lilas underline underline-offset-4">
            Sign in
          </a>{" "}
          to keep them on all your devices.
        </p>
      )}
      {items.length === 0 ? (
        <div className="flex flex-col items-center gap-5 rounded-3xl border border-ivoire/15 bg-ivoire/[0.055] px-6 py-16 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/charm-coeur.webp" alt="" aria-hidden="true" className="w-20 opacity-90" />
          <p className="font-display text-2xl text-ivoire">No favourites yet</p>
          <p className="max-w-md text-sm text-ivoire/70">
            Tap the heart on any bag to save it here and find it again later.
          </p>
          <a
            href="/boutique"
            className="inline-flex items-center rounded-full bg-ivoire px-6 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-denim transition-opacity hover:opacity-90"
          >
            Discover the shop
          </a>
        </div>
      ) : (
        <>
          <p className="text-sm text-ivoire/60">
            {items.length} saved bag{items.length > 1 ? "s" : ""}
          </p>
          <ul className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3">
            {items.map((c) => (
              <li key={c.product.id}>
                <ProductCard product={c.product} imageSrc={c.imageSrc} />
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

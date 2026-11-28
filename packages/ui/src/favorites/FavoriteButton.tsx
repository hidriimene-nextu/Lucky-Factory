"use client";

import { cx } from "../components/cx";
import { useFavorites } from "./use-favorites";

export interface FavoriteButtonProps {
  /** Slug du produit. */
  slug: string;
  /** Nom du produit (libellé accessible). */
  productName?: string;
  /** `sm` : pastille sur carte produit ; `lg` : bouton rond de la fiche produit. */
  size?: "sm" | "lg";
  className?: string;
}

const HEART =
  "M12 20.3s-8-4.7-8-10.6A4.4 4.4 0 0 1 8.4 5.2c1.5 0 2.8.7 3.6 1.9.8-1.2 2.1-1.9 3.6-1.9A4.4 4.4 0 0 1 20 9.7c0 5.9-8 10.6-8 10.6Z";

/** Bouton cœur relié aux favoris persistants. */
export function FavoriteButton({ slug, productName, size = "sm", className }: FavoriteButtonProps) {
  const { isFavorite, toggle } = useFavorites();
  const liked = isFavorite(slug);
  // Libellé constant (bouton bascule) : l'état est porté par aria-pressed.
  const label = productName ? `Add ${productName} to favourites` : "Add to favourites";

  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={liked}
      title={liked ? "Remove from favourites" : "Add to favourites"}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggle(slug);
      }}
      className={cx(
        "inline-flex shrink-0 items-center justify-center rounded-full text-ivoire transition-all duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-lilas active:scale-90",
        size === "sm"
          ? "h-8 w-8 border border-ivoire/15 bg-nuit/60 backdrop-blur-sm hover:bg-nuit/80"
          : "h-12 w-12 border border-ivoire/25 hover:bg-lilas/20",
        liked && size === "lg" && "border-lilas-deep",
        className,
      )}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className={cx(size === "sm" ? "h-4 w-4" : "h-5 w-5", liked && "text-lilas-deep")}
        fill={liked ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      >
        <path d={HEART} />
      </svg>
    </button>
  );
}

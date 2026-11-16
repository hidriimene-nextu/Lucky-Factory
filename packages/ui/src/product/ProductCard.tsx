"use client";

import { useState } from "react";
import type { Product } from "@lf/core/schemas";
import { Badge } from "../components/Badge";
import type { BadgeKind } from "../components/Badge";
import { cx } from "../components/cx";
import { PriceTag } from "./PriceTag";

export interface ProductCardProps {
  product: Product;
  /** Custom link (defaults to /boutique/<slug>). */
  href?: string;
  /** Custom image (defaults to /generated/<first imageKey>.webp). */
  imageSrc?: string;
  className?: string;
}

const BADGE_LABELS: Record<BadgeKind, string> = {
  nouveaute: "New",
  upcycle: "Upcycled",
  "edition-limitee": "Limited edition",
};

/** Catalogue card: square photo on light grey, heart top-right, name, price and arrow. */
export function ProductCard({ product, href, imageSrc, className }: ProductCardProps) {
  const [liked, setLiked] = useState(false);
  const link = href ?? `/boutique/${product.slug}`;
  const firstKey = product.imageKeys[0];
  const src = imageSrc ?? (firstKey ? `/generated/${firstKey}.webp` : undefined);
  const soldOut = product.stock <= 0;

  return (
    <article
      data-soldout={soldOut ? "true" : undefined}
      className={cx(
        "group relative overflow-hidden rounded-2xl bg-white shadow-soft transition-shadow duration-300 hover:shadow-card",
        className,
      )}
    >
      <a
        href={link}
        className="block rounded-2xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-denim"
      >
        <div className="relative aspect-square overflow-hidden rounded-t-2xl bg-[#EEEEF1]">
          {src && (
            <img
              src={src}
              alt={`${product.name} — upcycled Lucky Factory bag`}
              loading="lazy"
              className={cx(
                "h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105",
                soldOut && "opacity-50 grayscale",
              )}
            />
          )}
          {product.badges.length > 0 && (
            <div className="absolute left-2.5 top-2.5 flex max-w-[70%] flex-wrap gap-1.5">
              {product.badges.map((b) => (
                <Badge key={b} kind={b} className="px-2 py-0.5 text-[9px] tracking-[0.08em] shadow-none">
                  {BADGE_LABELS[b]}
                </Badge>
              ))}
            </div>
          )}
          {soldOut && (
            <div className="absolute inset-0 flex items-center justify-center bg-ivoire/50">
              <span className="rounded-full bg-denim px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-ivoire">
                Sold out
              </span>
            </div>
          )}
        </div>
        <div className="flex flex-col gap-2 px-3 pb-3 pt-2.5">
          <h3 className="line-clamp-2 min-h-[2.5em] max-w-[9rem] font-body text-xs font-medium leading-tight text-denim">
            {product.name}
          </h3>
          <div className="flex items-center justify-between">
            <PriceTag cents={product.price} />
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="h-4 w-4 text-denim transition-transform duration-300 group-hover:translate-x-1"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M4 12h16M14 6l6 6-6 6" />
            </svg>
          </div>
        </div>
      </a>

      {/* Outside the link so a tap never navigates */}
      <button
        type="button"
        aria-label="Add to favourites"
        aria-pressed={liked}
        onClick={() => setLiked((v) => !v)}
        className="absolute right-2 top-2 inline-flex h-8 w-8 items-center justify-center rounded-full text-denim transition-colors hover:bg-white/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-denim"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className={cx("h-5 w-5", liked && "text-lilas-deep")}
          fill={liked ? "currentColor" : "none"}
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        >
          <path d="M12 20.3s-8-4.7-8-10.6A4.4 4.4 0 0 1 8.4 5.2c1.5 0 2.8.7 3.6 1.9.8-1.2 2.1-1.9 3.6-1.9A4.4 4.4 0 0 1 20 9.7c0 5.9-8 10.6-8 10.6Z" />
        </svg>
      </button>
    </article>
  );
}

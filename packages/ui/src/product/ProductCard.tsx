"use client";

import { useRef, useState } from "react";
import type { PointerEvent } from "react";
import type { Product } from "@lf/core/schemas";
import { Badge } from "../components/Badge";
import type { BadgeKind } from "../components/Badge";
import { cx } from "../components/cx";
import { MATERIAL_LABELS } from "./format";
import { PriceTag } from "./PriceTag";

/** Tilt intensity in degrees, matching the reference mockup's default (data-tiltmax absent -> 9). */
const TILT_MAX = 9;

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

/**
 * Catalogue card: dark "glass" card (reproduces docs/Lucky_Factory.html's
 * .card) with a pointer-tracked 3D tilt + radial glare, a single dark glass
 * tag chip top-left, a persistent dark heart pill top-right, and a meta row
 * (name, material, price) with a circular "go" arrow button.
 */
export function ProductCard({ product, href, imageSrc, className }: ProductCardProps) {
  const [liked, setLiked] = useState(false);
  const articleRef = useRef<HTMLElement>(null);
  const link = href ?? `/boutique/${product.slug}`;
  const firstKey = product.imageKeys[0];
  const src = imageSrc ?? (firstKey ? `/generated/${firstKey}.webp` : undefined);
  const soldOut = product.stock <= 0;

  function handlePointerMove(e: PointerEvent<HTMLElement>) {
    if (e.pointerType === "touch") return;
    const el = articleRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.style.setProperty("--ry", `${((x - 0.5) * 2 * TILT_MAX).toFixed(2)}deg`);
    el.style.setProperty("--rx", `${((0.5 - y) * 2 * TILT_MAX).toFixed(2)}deg`);
    el.style.setProperty("--mx", `${x * 100}%`);
    el.style.setProperty("--my", `${y * 100}%`);
    el.classList.add("tilt-live");
  }

  function handlePointerLeave() {
    const el = articleRef.current;
    if (!el) return;
    el.classList.remove("tilt-live");
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
  }

  return (
    <article
      ref={articleRef}
      data-tilt=""
      data-soldout={soldOut ? "true" : undefined}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={cx(
        "group relative flex flex-col overflow-hidden rounded-[20px] border border-ivoire/15 bg-ivoire/[0.055] shadow-soft backdrop-blur-sm transition-shadow duration-300 hover:shadow-card",
        className,
      )}
    >
      <a
        href={link}
        className="block focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lilas"
      >
        <div className="relative aspect-[1/1.08] w-full overflow-hidden bg-brume">
          {src && (
            <img
              src={src}
              alt={`${product.name} — upcycled Lucky Factory bag`}
              loading="lazy"
              className={cx(
                "h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.06]",
                soldOut && "opacity-50 grayscale",
              )}
            />
          )}
          {product.badges.length > 0 && (
            <div className="absolute left-3 top-3 flex max-w-[70%] flex-wrap gap-1.5">
              {product.badges.map((b) => (
                <Badge
                  key={b}
                  kind={b}
                  className="!bg-nuit/65 !text-ivoire border !border-ivoire/15 px-2.5 py-1 text-[9px] tracking-[0.1em] !shadow-none backdrop-blur-sm"
                >
                  {BADGE_LABELS[b]}
                </Badge>
              ))}
            </div>
          )}
          {soldOut && (
            <div className="absolute inset-0 flex items-center justify-center bg-nuit/60">
              <span className="rounded-full bg-denim px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-ivoire">
                Sold out
              </span>
            </div>
          )}
          {/* Radial highlight that follows the pointer, see [data-tilt]/.card-glare in styles.css */}
          <span className="card-glare" aria-hidden="true" />
        </div>
        <div className="flex items-end justify-between gap-2 px-4 py-3.5">
          <div className="flex flex-col text-xs text-ivoire/60">
            <h3 className="line-clamp-2 font-body text-sm font-semibold leading-tight text-ivoire">
              {product.name}
            </h3>
            <span>{MATERIAL_LABELS[product.material]}</span>
            <PriceTag cents={product.price} className="mt-1.5 text-sm font-bold" />
          </div>
          <span
            aria-hidden="true"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-ivoire/15 bg-ivoire/10 text-ivoire transition-colors duration-200 group-hover:bg-ivoire group-hover:text-nuit"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M4 12h16M14 6l6 6-6 6" />
            </svg>
          </span>
        </div>
      </a>

      {/* Outside the link so a tap never navigates */}
      <button
        type="button"
        aria-label="Add to favourites"
        aria-pressed={liked}
        onClick={() => setLiked((v) => !v)}
        className="absolute right-2.5 top-2.5 inline-flex h-8 w-8 items-center justify-center rounded-full border border-ivoire/15 bg-nuit/60 text-ivoire backdrop-blur-sm transition-colors hover:bg-nuit/80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-lilas"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className={cx("h-4 w-4", liked && "text-lilas-deep")}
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

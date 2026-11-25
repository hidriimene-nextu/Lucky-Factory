"use client";

import { useState } from "react";
import type { Product } from "@lf/core/schemas";
import { productToCartItem } from "@lf/core/cart";
import { useCart } from "@lf/ui/cart/use-cart";
import { Button } from "@lf/ui/components/Button";
import { cx } from "@lf/ui/components/cx";

export interface ProductActionsProps {
  product: Product;
  className?: string;
}

/**
 * Mockup screen 03: a primary "Add to cart" button next to a circular heart
 * (favourite) toggle. The heart never touches the cart — it is purely local
 * UI state, matching the `ProductCard` favourite button's aria-label.
 */
export function ProductActions({ product, className }: ProductActionsProps) {
  const { add } = useCart();
  const [liked, setLiked] = useState(false);
  const soldOut = product.stock <= 0;

  return (
    <div className={cx("flex items-center gap-4", className)}>
      {soldOut ? (
        <Button
          size="lg"
          variant="outline"
          withIcon={false}
          disabled
          className="flex-1 !border-ivoire/30 !bg-transparent !text-ivoire sm:flex-none"
        >
          Sold out
        </Button>
      ) : (
        <Button
          size="lg"
          className="flex-1 sm:flex-none"
          onClick={() => add(productToCartItem(product))}
        >
          Add to cart
        </Button>
      )}

      <button
        type="button"
        aria-label="Add to favourites"
        aria-pressed={liked}
        onClick={() => setLiked((v) => !v)}
        className={cx(
          "inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-ivoire/25 text-ivoire transition-colors hover:bg-lilas/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-lilas",
          liked && "border-lilas-deep",
        )}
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
    </div>
  );
}

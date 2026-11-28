"use client";

import type { Product } from "@lf/core/schemas";
import { productToCartItem } from "@lf/core/cart";
import { useCart } from "@lf/ui/cart/use-cart";
import { Button } from "@lf/ui/components/Button";
import { cx } from "@lf/ui/components/cx";
import { FavoriteButton } from "@lf/ui/favorites/FavoriteButton";

export interface ProductActionsProps {
  product: Product;
  className?: string;
}

/**
 * Mockup screen 03: a primary "Add to cart" button next to a circular heart
 * (favourite) toggle. The heart never touches the cart: it is saved in the
 * favourites (localStorage + account when signed in), shared with every
 * `ProductCard` and the header counter.
 */
export function ProductActions({ product, className }: ProductActionsProps) {
  const { add } = useCart();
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

      <FavoriteButton slug={product.slug} size="lg" />
    </div>
  );
}

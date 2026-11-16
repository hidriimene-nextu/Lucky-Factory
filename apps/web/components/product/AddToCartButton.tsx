"use client";

import { useState } from "react";
import type { Product } from "@lf/core/schemas";
import { productToCartItem } from "@lf/core/cart";
import { useCart } from "@lf/ui/cart/use-cart";
import { Button } from "@lf/ui/components/Button";

export interface AddToCartButtonProps {
  product: Product;
}

/** Bouton d'ajout au panier : confirme l'ajout et propose d'ouvrir le panier. */
export function AddToCartButton({ product }: AddToCartButtonProps) {
  const { add } = useCart();
  const [added, setAdded] = useState(false);

  if (product.stock <= 0) {
    return (
      <Button size="lg" variant="outline" withIcon={false} disabled className="w-full sm:w-auto">
        Épuisé
      </Button>
    );
  }

  if (added) {
    return (
      <div className="flex flex-wrap items-center gap-4" aria-live="polite">
        <span className="font-body text-base font-semibold text-denim">Ajouté ✓</span>
        <Button href="/panier" variant="outline" size="lg">
          Voir le panier
        </Button>
      </div>
    );
  }

  return (
    <Button
      size="lg"
      className="w-full sm:w-auto"
      onClick={() => {
        add(productToCartItem(product));
        setAdded(true);
      }}
    >
      Ajouter au panier
    </Button>
  );
}

"use client";

import { Header } from "@lf/ui/product/Header";
import { useCart } from "@lf/ui/cart/use-cart";

/** En-tête du site relié au panier persistant (nombre total d'articles). */
export function SiteHeader() {
  const { cart } = useCart();
  const count = cart.items.reduce((sum, item) => sum + item.quantity, 0);
  return <Header cartCount={count} />;
}

export default SiteHeader;

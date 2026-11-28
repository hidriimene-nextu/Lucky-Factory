"use client";

import { Header } from "@lf/ui/product/Header";
import { useCart } from "@lf/ui/cart/use-cart";

export interface SiteHeaderProps {
  /** Destination of the account icon: `/profil` when signed in, `/connexion` otherwise. */
  accountHref?: string;
}

/** En-tête du site relié au panier persistant (nombre total d'articles). */
export function SiteHeader({ accountHref }: SiteHeaderProps) {
  const { cart } = useCart();
  const count = cart.items.reduce((sum, item) => sum + item.quantity, 0);
  return <Header cartCount={count} accountHref={accountHref} />;
}

export default SiteHeader;

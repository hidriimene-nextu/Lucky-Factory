import type { Metadata } from "next";
import { CartItemsList } from "../../components/cart/CartItemsList";
import { getCurrentUser } from "../../lib/auth";

export const metadata: Metadata = {
  title: "Cart",
  description: "Your Lucky Factory cart: review your pieces and complete your order.",
};

export const dynamic = "force-dynamic";

/**
 * The cart itself stays open to guests (it lives in localStorage, not the
 * account) — only placing the order at /panier/commande requires being
 * signed in. We still read the session here to show a signed-out visitor a
 * heads-up before they reach the checkout redirect.
 */
export default async function PanierPage() {
  const user = await getCurrentUser();
  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-12 sm:px-8 lg:py-20">
      <header className="mb-10 lg:mb-14">
        <p className="mb-3 text-xs font-medium uppercase tracking-[0.2em] text-lilas-deep">Lucky Factory</p>
        <h1 className="font-display text-4xl text-ivoire sm:text-5xl">Cart</h1>
      </header>
      <CartItemsList signedIn={Boolean(user)} />
    </main>
  );
}

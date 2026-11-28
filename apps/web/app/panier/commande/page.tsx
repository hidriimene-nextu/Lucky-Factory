import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CheckoutView } from "../../../components/cart/CheckoutView";
import { getCurrentUser } from "../../../lib/auth";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Complete your Lucky Factory order: shipping address and payment.",
};

export const dynamic = "force-dynamic";

/**
 * Checkout requires an account: the cart itself stays open to guests (see
 * /panier), but placing an order needs someone to redirect to and to attach
 * the order to. Signed-out visitors are sent to /connexion and come straight
 * back here once logged in (their cart is untouched — it lives in
 * localStorage, not tied to the session).
 */
export default async function PanierCommandePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/connexion?next=/panier/commande");

  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-12 sm:px-8 lg:py-20">
      <header className="mb-10 lg:mb-14">
        <p className="mb-3 text-xs font-medium uppercase tracking-[0.2em] text-lilas-deep">Lucky Factory</p>
        <h1 className="font-display text-4xl text-ivoire sm:text-5xl">Checkout</h1>
      </header>
      <CheckoutView accountEmail={user.email} accountName={user.name ?? undefined} />
    </main>
  );
}

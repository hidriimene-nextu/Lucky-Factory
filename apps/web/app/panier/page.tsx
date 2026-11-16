import type { Metadata } from "next";
import { CartView } from "../../components/cart/CartView";

export const metadata: Metadata = {
  title: "Panier",
  description: "Votre panier Lucky Factory : vérifiez vos pièces et finalisez votre commande.",
};

export default function PanierPage() {
  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-12 sm:px-8 lg:py-20">
      <header className="mb-10 lg:mb-14">
        <p className="mb-3 text-xs font-medium uppercase tracking-[0.2em] text-lilas-deep">Lucky Factory</p>
        <h1 className="font-display text-4xl text-denim sm:text-5xl">Votre panier</h1>
      </header>
      <CartView />
    </main>
  );
}

import type { Metadata } from "next";
import { CheckoutView } from "../../../components/cart/CheckoutView";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Complete your Lucky Factory order: shipping address and payment.",
};

export default function PanierCommandePage() {
  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-12 sm:px-8 lg:py-20">
      <header className="mb-10 lg:mb-14">
        <p className="mb-3 text-xs font-medium uppercase tracking-[0.2em] text-lilas-deep">Lucky Factory</p>
        <h1 className="font-display text-4xl text-ivoire sm:text-5xl">Checkout</h1>
      </header>
      <CheckoutView />
    </main>
  );
}

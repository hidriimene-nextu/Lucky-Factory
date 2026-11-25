import type { Metadata } from "next";
import { CartItemsList } from "../../components/cart/CartItemsList";

export const metadata: Metadata = {
  title: "Cart",
  description: "Your Lucky Factory cart: review your pieces and complete your order.",
};

export default function PanierPage() {
  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-12 sm:px-8 lg:py-20">
      <header className="mb-10 lg:mb-14">
        <p className="mb-3 text-xs font-medium uppercase tracking-[0.2em] text-lilas-deep">Lucky Factory</p>
        <h1 className="font-display text-4xl text-ivoire sm:text-5xl">Cart</h1>
      </header>
      <CartItemsList />
    </main>
  );
}

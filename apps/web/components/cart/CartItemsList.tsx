"use client";

/**
 * Editable cart line list for the standalone /panier page: one row per item
 * (photo, name, unit price, quantity +/- control, remove button) plus a
 * subtotal and a "Proceed to checkout" link to /panier/commande. The empty
 * state message ("Your cart is empty" / "Shop the collection") is the one
 * that used to live in the merged CartView.
 */
import { cartItemHref, type CartItem } from "@lf/core/cart";
import { formatPrice } from "@lf/ui/product/format";
import { useCart } from "@lf/ui/cart/use-cart";
import { Button } from "@lf/ui/components/Button";
import { Card } from "@lf/ui/components/Card";
import { getImage } from "../../lib/images";

function lineImage(item: CartItem): string {
  if (item.imageUrl) return item.imageUrl; // aperçu IA d'un sac personnalisé
  return item.imageKey.startsWith("custom:") ? getImage("placeholder").src : getImage(item.imageKey).src;
}

export interface CartItemsListProps {
  /** Whether a customer is currently signed in (checkout requires it; the cart itself never does). */
  signedIn?: boolean;
}

export function CartItemsList({ signedIn = false }: CartItemsListProps) {
  const { cart, ready, remove, setQty } = useCart();

  const subtotal = cart.items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);

  if (!ready) {
    return (
      <div aria-busy="true" className="grid gap-4 py-10">
        <div className="h-28 animate-pulse rounded-3xl bg-ivoire/10" />
        <div className="h-28 animate-pulse rounded-3xl bg-ivoire/10" />
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <Card className="mx-auto flex max-w-xl flex-col items-center gap-6 px-8 py-16 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/charm-coeur.webp" alt="" aria-hidden="true" className="w-16 drop-shadow-md" />
        <p className="font-display text-2xl text-denim">Your cart is empty</p>
        <p className="text-sm text-denim/70">
          Discover our upcycled pieces and made-to-order designs.
        </p>
        <Button href="/boutique">Shop the collection</Button>
      </Card>
    );
  }

  return (
    <div className="grid gap-8">
      <Card className="flex flex-col gap-6 p-6">
        <ul className="flex flex-col gap-6">
          {cart.items.map((item) => (
            <li key={item.key} className="flex items-center gap-4 border-b border-argent/60 pb-6 last:border-0 last:pb-0">
              <a
                href={cartItemHref(item) ?? undefined}
                aria-label={item.kind === "customization" ? `See your design: ${item.name}` : `See ${item.name}`}
                className="h-20 w-16 shrink-0 overflow-hidden rounded-xl bg-poudre/40 transition-opacity hover:opacity-85"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={lineImage(item)}
                  alt=""
                  className="h-full w-full object-cover"
                  onError={(e) => {
                    // Aperçu expiré ou introuvable : image générique.
                    const fallback = getImage("placeholder").src;
                    if (!e.currentTarget.src.endsWith(fallback)) e.currentTarget.src = fallback;
                  }}
                />
              </a>
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <a
                  href={cartItemHref(item) ?? undefined}
                  className="truncate text-sm font-medium text-denim underline-offset-4 hover:underline"
                >
                  {item.name}
                </a>
                <span className="text-xs text-denim/60">{formatPrice(item.unitPrice)} each</span>
                {item.kind === "customization" && cartItemHref(item) && (
                  <a href={cartItemHref(item)!} className="w-fit text-xs font-semibold text-lilas-deep hover:underline">
                    ✦ See my design
                  </a>
                )}
                <div className="mt-1 flex items-center gap-2">
                  <button
                    type="button"
                    aria-label={`Decrease quantity of ${item.name}`}
                    onClick={() => setQty(item.key, item.quantity - 1)}
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-argent text-denim transition-colors duration-200 hover:border-lilas-deep"
                  >
                    −
                  </button>
                  <span className="min-w-[2ch] text-center text-sm text-denim" aria-label={`Quantity: ${item.quantity}`}>
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    aria-label={`Increase quantity of ${item.name}`}
                    disabled={item.isUnique}
                    onClick={() => setQty(item.key, item.quantity + 1)}
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-argent text-denim transition-colors duration-200 hover:border-lilas-deep disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    +
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(item.key)}
                    className="ml-3 text-xs font-medium uppercase tracking-[0.1em] text-denim/60 underline-offset-4 hover:text-denim hover:underline"
                  >
                    Remove
                  </button>
                </div>
              </div>
              <span className="text-sm font-semibold tabular-nums text-denim">
                {formatPrice(item.unitPrice * item.quantity)}
              </span>
            </li>
          ))}
        </ul>
      </Card>

      <Card className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-baseline justify-between gap-4 text-base sm:justify-start">
          <span className="text-denim/70">Subtotal</span>
          <span className="font-semibold tabular-nums text-denim">{formatPrice(subtotal)}</span>
        </div>
        <Button href="/panier/commande" size="lg" className="w-full sm:w-auto">
          Proceed to checkout
        </Button>
      </Card>
      {!signedIn && (
        <p className="text-center text-sm text-ivoire/70">
          You&apos;ll need to{" "}
          <a href="/connexion?next=/panier/commande" className="font-semibold text-ivoire underline underline-offset-4">
            log in
          </a>{" "}
          to complete your order — your cart will be waiting for you.
        </p>
      )}
    </div>
  );
}

export default CartItemsList;

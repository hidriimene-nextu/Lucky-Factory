"use client";

/**
 * Checkout view — screen 06 "Payment" of the UX mockup: a vertical 2-step
 * progress indicator, a shipping address form (with an optional distinct
 * billing address), a Standard/Express shipping method selector and an
 * order summary panel with the "Pay" button (POST /api/checkout).
 *
 * This is the former (pre-split) CartView, unchanged in logic: it used to
 * also render the cart line list, which now lives on the standalone
 * /panier page (see CartItemsList.tsx) and is reached from here via the
 * Cart's read-only list in OrderSummary.
 */
import { useMemo, useState, type FormEvent } from "react";
import type { CartItem } from "@lf/core/cart";
import type { ShippingMethod } from "@lf/core/schemas";
import { shippingCost } from "@lf/core/pricing";
import { useCart } from "@lf/ui/cart/use-cart";
import { Button } from "@lf/ui/components/Button";
import { Card } from "@lf/ui/components/Card";
import { CheckoutSteps } from "./CheckoutSteps";
import { AddressFields, DEFAULT_ADDRESS, type AddressValue } from "./AddressFields";
import { ShippingMethodSelector } from "./ShippingMethodSelector";
import { OrderSummary } from "./OrderSummary";

/** Line sent to the API: absent ids are omitted (never null). */
interface CheckoutItem {
  kind: CartItem["kind"];
  productId?: string;
  customizationId?: string;
  quantity: number;
}

function toCheckoutItem(item: CartItem): CheckoutItem {
  const out: CheckoutItem = { kind: item.kind, quantity: item.quantity };
  if (item.kind === "product" && item.productId) out.productId = item.productId;
  if (item.kind === "customization" && item.customizationId) out.customizationId = item.customizationId;
  return out;
}

export interface CheckoutViewProps {
  /** Signed-in customer's e-mail: prefills the order-confirmation field. */
  accountEmail?: string;
  /** Signed-in customer's name: prefills the shipping full name. */
  accountName?: string;
  /** Default address from the customer's address book: prefills the shipping form. */
  savedAddress?: AddressValue;
}

export function CheckoutView({ accountEmail = "", accountName = "", savedAddress }: CheckoutViewProps) {
  const [email, setEmail] = useState(accountEmail);
  const [shippingAddress, setShippingAddress] = useState<AddressValue>(
    savedAddress ? { ...savedAddress } : { ...DEFAULT_ADDRESS, fullName: accountName },
  );
  const [billingSame, setBillingSame] = useState(true);
  const [billingAddress, setBillingAddress] = useState<AddressValue>({ ...DEFAULT_ADDRESS });
  const [shippingMethod, setShippingMethod] = useState<ShippingMethod>("standard");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { cart, ready, clear } = useCart(shippingAddress.country);

  const subtotal = useMemo(
    () => cart.items.reduce((s, i) => s + i.unitPrice * i.quantity, 0),
    [cart.items],
  );
  const shipping =
    cart.items.length === 0 ? 0 : shippingCost(shippingAddress.country || "FR", subtotal, shippingMethod);
  const total = subtotal + shipping;

  // Cart loading (after mount, client-side only).
  if (!ready) {
    return (
      <div aria-busy="true" className="grid gap-4 py-10">
        <div className="h-28 animate-pulse rounded-3xl bg-ivoire/10" />
        <div className="h-28 animate-pulse rounded-3xl bg-ivoire/10" />
      </div>
    );
  }

  // Empty cart.
  if (cart.items.length === 0) {
    return (
      <Card className="mx-auto flex max-w-xl flex-col items-center gap-6 px-8 py-16 text-center">
        <span aria-hidden="true" className="text-3xl text-lilas-deep">
          ✦
        </span>
        <p className="font-display text-2xl text-denim">Your cart is empty</p>
        <p className="text-sm text-denim/70">
          Discover our upcycled pieces and made-to-order designs.
        </p>
        <Button href="/panier">Back to cart</Button>
      </Card>
    );
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError(null);

    const shipTo: AddressValue = {
      fullName: shippingAddress.fullName.trim(),
      line1: shippingAddress.line1.trim(),
      city: shippingAddress.city.trim(),
      postalCode: shippingAddress.postalCode.trim(),
      country: shippingAddress.country,
    };

    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cart.items.map(toCheckoutItem),
          customer: { email: email.trim(), name: shipTo.fullName },
          country: shipTo.country,
          shippingAddress: shipTo,
          shippingMethod,
          ...(billingSame
            ? {}
            : {
                billingAddress: {
                  fullName: billingAddress.fullName.trim(),
                  line1: billingAddress.line1.trim(),
                  city: billingAddress.city.trim(),
                  postalCode: billingAddress.postalCode.trim(),
                  country: billingAddress.country,
                },
              }),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setError(data.error ?? "Payment could not be started. Please try again.");
        setSubmitting(false);
        return;
      }
      clear();
      window.location.assign(data.url);
    } catch {
      setError("Connection failed. Check your network and try again.");
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_380px]">
      <section className="flex flex-col gap-8">
        <CheckoutSteps />

        <Card className="flex flex-col gap-6 p-6">
          <h2 className="font-display text-xl text-denim">Shipping address</h2>
          <label htmlFor="checkout-email" className="flex flex-col gap-1 text-sm text-denim">
            Email (for your order confirmation)
            <input
              id="checkout-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="rounded-xl border border-argent/70 px-3 py-2 text-sm"
            />
          </label>
          <AddressFields idPrefix="shipping" value={shippingAddress} onChange={setShippingAddress} />

          <label className="flex items-center gap-2 text-sm text-denim">
            <input
              type="checkbox"
              checked={billingSame}
              onChange={(e) => setBillingSame(e.target.checked)}
              className="h-4 w-4 accent-denim"
            />
            Billing address is the same as shipping
          </label>

          {!billingSame && (
            <div className="flex flex-col gap-4 border-t border-argent/70 pt-4">
              <h3 className="font-display text-lg text-denim">Billing address</h3>
              <AddressFields idPrefix="billing" value={billingAddress} onChange={setBillingAddress} />
            </div>
          )}
        </Card>

        <Card className="flex flex-col gap-4 p-6">
          <ShippingMethodSelector
            country={shippingAddress.country}
            subtotal={subtotal}
            value={shippingMethod}
            onChange={setShippingMethod}
          />
        </Card>
      </section>

      <aside className="lg:sticky lg:top-24">
        <OrderSummary
          items={cart.items}
          subtotal={subtotal}
          shipping={shipping}
          total={total}
          submitting={submitting}
          error={error}
        />
      </aside>
    </form>
  );
}

export default CheckoutView;

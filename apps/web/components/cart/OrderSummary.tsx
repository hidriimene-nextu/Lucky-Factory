/**
 * Order summary panel (screen 06 "Payment" of the UX mockup): line
 * thumbnails/quantities, subtotal/shipping/total and the "Pay" button.
 */
import { cartItemHref, type CartItem } from "@lf/core/cart";
import { formatPrice } from "@lf/ui/product/format";
import { Card } from "@lf/ui/components/Card";
import { Button } from "@lf/ui/components/Button";
import { getImage } from "../../lib/images";

function lineImage(item: CartItem): string {
  if (item.imageUrl) return item.imageUrl; // aperçu IA d'un sac personnalisé
  return item.imageKey.startsWith("custom:") ? getImage("placeholder").src : getImage(item.imageKey).src;
}

function LockIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="4" y="11" width="16" height="9" rx="2" />
      <path d="M7.5 11V7.5a4.5 4.5 0 0 1 9 0V11" />
    </svg>
  );
}

export interface OrderSummaryProps {
  items: CartItem[];
  subtotal: number;
  shipping: number;
  total: number;
  submitting: boolean;
  error: string | null;
}

export function OrderSummary({ items, subtotal, shipping, total, submitting, error }: OrderSummaryProps) {
  return (
    <Card role="region" aria-label="Order summary" className="flex flex-col gap-6 p-6">
      <h2 className="font-display text-xl text-denim">Order summary</h2>

      <ul className="flex flex-col gap-4">
        {items.map((item) => (
          <li key={item.key} className="flex items-center gap-4">
            <a
              href={cartItemHref(item) ?? undefined}
              aria-label={`See ${item.name}`}
              className="h-16 w-14 shrink-0 overflow-hidden rounded-xl bg-poudre/40 transition-opacity hover:opacity-85"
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
            <div className="flex min-w-0 flex-1 flex-col">
              <a
                href={cartItemHref(item) ?? undefined}
                className="truncate text-sm font-medium text-denim underline-offset-4 hover:underline"
              >
                {item.name}
              </a>
              <span className="text-xs text-denim/60">Qty {item.quantity}</span>
            </div>
            <span className="text-sm font-semibold tabular-nums text-denim">
              {formatPrice(item.unitPrice * item.quantity)}
            </span>
          </li>
        ))}
      </ul>

      <dl className="flex flex-col gap-3 border-t border-argent/70 pt-4 text-sm">
        <div className="flex justify-between">
          <dt className="text-denim/70">Subtotal</dt>
          <dd className="tabular-nums text-denim">{formatPrice(subtotal)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-denim/70">Shipping</dt>
          <dd className="tabular-nums text-denim">{formatPrice(shipping)}</dd>
        </div>
        <div className="flex justify-between border-t border-argent/70 pt-3 text-base font-semibold">
          <dt className="text-denim">Total</dt>
          <dd className="tabular-nums text-denim">{formatPrice(total)}</dd>
        </div>
      </dl>

      {error && (
        <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <Button type="submit" size="lg" withIcon={false} loading={submitting} className="w-full gap-2">
        <LockIcon />
        Pay
      </Button>
      <p className="text-center text-xs text-denim/60">Secure payment · Returns within 14 days</p>
    </Card>
  );
}

export default OrderSummary;

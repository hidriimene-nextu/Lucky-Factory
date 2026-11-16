"use client";

/**
 * Vue du panier : lignes, choix du pays de livraison, récapitulatif et
 * formulaire de paiement (POST /api/checkout).
 */
import { useState, type FormEvent } from "react";
import type { CartItem } from "@lf/core/cart";
import { FREE_SHIPPING_THRESHOLD } from "@lf/core/pricing";
import { useCart } from "@lf/ui/cart/use-cart";
import { formatPrice } from "@lf/ui/product/format";
import { Button } from "@lf/ui/components/Button";
import { Input } from "@lf/ui/components/Input";
import { QuantityStepper } from "@lf/ui/components/QuantityStepper";
import { Card } from "@lf/ui/components/Card";
import { getImage } from "../../lib/images";

/** Pays de livraison proposés (code ISO → libellé français). */
export const SHIPPING_COUNTRIES: ReadonlyArray<{ code: string; label: string }> = [
  { code: "FR", label: "France" },
  { code: "BE", label: "Belgique" },
  { code: "DE", label: "Allemagne" },
  { code: "IT", label: "Italie" },
  { code: "ES", label: "Espagne" },
  { code: "NL", label: "Pays-Bas" },
  { code: "LU", label: "Luxembourg" },
];

/** Ligne envoyée à l'API : les identifiants absents sont omis (jamais null). */
interface CheckoutItem {
  kind: CartItem["kind"];
  productId?: string;
  customizationId?: string;
  quantity: number;
}

/** Construit la ligne de commande attendue par /api/checkout. */
function toCheckoutItem(item: CartItem): CheckoutItem {
  const out: CheckoutItem = { kind: item.kind, quantity: item.quantity };
  if (item.kind === "product" && item.productId) out.productId = item.productId;
  if (item.kind === "customization" && item.customizationId) out.customizationId = item.customizationId;
  return out;
}

/** Image d'une ligne : placeholder pour les créations personnalisées. */
function lineImage(item: CartItem): string {
  return item.imageKey.startsWith("custom:") ? getImage("placeholder").src : getImage(item.imageKey).src;
}

export function CartView() {
  const [country, setCountry] = useState("FR");
  const { cart, totals, ready, remove, setQty, clear } = useCart(country);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Chargement du panier (après montage côté client)
  if (!ready) {
    return (
      <div aria-busy="true" className="grid gap-4 py-10">
        <div className="h-28 animate-pulse rounded-3xl bg-white/60" />
        <div className="h-28 animate-pulse rounded-3xl bg-white/60" />
      </div>
    );
  }

  // Panier vide
  if (cart.items.length === 0) {
    return (
      <Card className="mx-auto flex max-w-xl flex-col items-center gap-6 px-8 py-16 text-center">
        <span aria-hidden="true" className="text-3xl text-lilas-deep">
          ✦
        </span>
        <p className="font-display text-2xl text-denim">Votre panier est vide</p>
        <p className="text-sm text-denim/70">
          Découvrez nos pièces upcyclées et nos créations sur mesure.
        </p>
        <Button href="/boutique">Découvrir la boutique</Button>
      </Card>
    );
  }

  const remaining = FREE_SHIPPING_THRESHOLD - totals.subtotal;
  const progress = Math.min(100, Math.round((totals.subtotal / FREE_SHIPPING_THRESHOLD) * 100));

  async function onSubmit(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cart.items.map(toCheckoutItem),
          customer: { email: email.trim(), name: name.trim() },
          country,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setError(data.error ?? "Le paiement n'a pas pu être lancé. Veuillez réessayer.");
        setSubmitting(false);
        return;
      }
      clear();
      window.location.assign(data.url);
    } catch {
      setError("Connexion impossible. Vérifiez votre réseau et réessayez.");
      setSubmitting(false);
    }
  }

  return (
    <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_380px]">
      {/* Lignes du panier */}
      <section aria-label="Articles du panier">
        <ul className="flex flex-col gap-4">
          {cart.items.map((item) => (
            <li key={item.key}>
              <Card className="flex gap-5 p-4 sm:p-5">
                <div className="h-28 w-24 shrink-0 overflow-hidden rounded-2xl bg-poudre/40 sm:h-32 sm:w-28">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={lineImage(item)} alt="" className="h-full w-full object-cover" />
                </div>
                <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <h2 className="truncate font-display text-lg text-denim">{item.name}</h2>
                      <p className="mt-1 text-sm tabular-nums text-denim/70">{formatPrice(item.unitPrice)}</p>
                    </div>
                    <button
                      type="button"
                      aria-label={`Retirer ${item.name}`}
                      onClick={() => remove(item.key)}
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-denim/60 transition-colors duration-200 hover:bg-poudre/50 hover:text-denim focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lilas-deep"
                    >
                      <span aria-hidden="true">✕</span>
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    {item.isUnique ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-lilas/30 px-3 py-1 text-xs font-medium uppercase tracking-[0.14em] text-denim">
                        <span aria-hidden="true">✦</span> Pièce unique
                      </span>
                    ) : (
                      <QuantityStepper value={item.quantity} onChange={(q) => setQty(item.key, q)} />
                    )}
                    {item.quantity > 1 && (
                      <p className="text-sm font-semibold tabular-nums text-denim">
                        {formatPrice(item.unitPrice * item.quantity)}
                      </p>
                    )}
                  </div>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      </section>

      {/* Récapitulatif et paiement */}
      <aside className="lg:sticky lg:top-24">
        <Card className="flex flex-col gap-6 p-6">
          <h2 className="font-display text-xl text-denim">Récapitulatif</h2>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="cart-country"
              className="text-xs font-medium uppercase tracking-[0.14em] text-denim/80"
            >
              Pays de livraison
            </label>
            <select
              id="cart-country"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              className="h-12 rounded-full border border-argent bg-white/80 px-5 text-sm text-denim shadow-soft transition-all duration-200 hover:border-lilas focus-visible:border-lilas-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lilas-deep"
            >
              {SHIPPING_COUNTRIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <dl className="flex flex-col gap-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-denim/70">Sous-total</dt>
              <dd className="tabular-nums text-denim">{formatPrice(totals.subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-denim/70">Livraison</dt>
              <dd className="tabular-nums text-denim">
                {totals.shipping === 0 ? "Offerte" : formatPrice(totals.shipping)}
              </dd>
            </div>
            <div className="flex justify-between border-t border-argent/70 pt-3 text-base font-semibold">
              <dt className="text-denim">Total</dt>
              <dd className="tabular-nums text-denim">{formatPrice(totals.total)}</dd>
            </div>
          </dl>

          {remaining > 0 && (
            <div className="flex flex-col gap-2">
              <p className="text-xs text-denim/80">
                Plus que <strong className="tabular-nums">{formatPrice(remaining)}</strong> pour la livraison
                offerte
              </p>
              <div className="h-1.5 overflow-hidden rounded-full bg-argent/60" aria-hidden="true">
                <div className="h-full rounded-full bg-lilas-deep transition-all duration-500" style={{ width: `${progress}%` }} />
              </div>
            </div>
          )}

          <form onSubmit={onSubmit} className="flex flex-col gap-4">
            <Input
              label="E-mail"
              type="email"
              name="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Input
              label="Nom complet"
              type="text"
              name="name"
              autoComplete="name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            {error && (
              <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </p>
            )}
            <Button type="submit" size="lg" loading={submitting} className="w-full">
              Payer
            </Button>
            <p className="text-center text-xs text-denim/60">Paiement sécurisé · Retours sous 14 jours</p>
          </form>
        </Card>
      </aside>
    </div>
  );
}

export default CartView;

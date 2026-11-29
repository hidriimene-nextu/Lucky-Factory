"use client";

import { useState } from "react";
import { useCart } from "@lf/ui/cart/use-cart";

export interface SavedCreationActionsProps {
  id: string;
  name: string;
  price: number;
  /** Aperçu IA (ou photo du vêtement) affiché dans le panier. */
  imageUrl?: string | null;
}

/** Actions d'une création enregistrée (jamais commandée) : ajouter au panier, supprimer. */
export function SavedCreationActions({ id, name, price, imageUrl }: SavedCreationActionsProps) {
  const { cart, ready, add, remove } = useCart();
  const key = `customization:${id}`;
  const inCart = cart.items.some((i) => i.key === key);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleted, setDeleted] = useState(false);

  async function onDelete() {
    if (!window.confirm("Delete this saved design? This can't be undone.")) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/customizations/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setError(data.error ?? "Couldn't delete this design.");
        return;
      }
      remove(key);
      setDeleted(true);
      window.location.reload();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (deleted) return <p className="text-xs text-ivoire/55">Design deleted.</p>;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
        {ready && inCart ? (
          <a href="/panier" className="rounded-full bg-ivoire px-4 py-2 text-denim hover:bg-white">
            In your cart ✓ · Checkout →
          </a>
        ) : (
          <button
            type="button"
            disabled={!ready}
            onClick={() =>
              add({
                key,
                kind: "customization",
                productId: null,
                customizationId: id,
                name,
                unitPrice: price,
                quantity: 1,
                imageKey: `custom:${id}`,
                ...(imageUrl && /^(https?:\/\/|\/)/.test(imageUrl) ? { imageUrl } : {}),
                isUnique: true,
              })
            }
            className="rounded-full bg-lilas px-4 py-2 text-denim hover:bg-lilas-deep disabled:opacity-60"
          >
            Add to cart +
          </button>
        )}
        <button type="button" disabled={busy} onClick={onDelete} className="rounded-full px-3 py-2 text-red-300 hover:bg-red-500/10">
          Delete
        </button>
      </div>
      {error && (
        <p role="alert" className="text-xs text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}

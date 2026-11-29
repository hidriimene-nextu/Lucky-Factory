"use client";

import { useEffect, useRef, useState } from "react";
import type { CartItem } from "@lf/core/cart";
import { CART_ADDED_EVENT } from "@lf/ui/cart/use-cart";
import { formatPrice } from "@lf/ui/product/format";
import { getImage } from "../../lib/images";

function imageOf(item: CartItem): string {
  if (item.imageUrl) return item.imageUrl;
  return item.imageKey.startsWith("custom:") ? getImage("placeholder").src : getImage(item.imageKey).src;
}

/**
 * Notification « Added to your cart » : apparaît sous l'en-tête à chaque ajout
 * au panier (photo, nom, prix, accès au panier) et disparaît seule.
 */
export function CartToast() {
  const [item, setItem] = useState<CartItem | null>(null);
  const [visible, setVisible] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const onAdded = (e: Event) => {
      const detail = (e as CustomEvent<CartItem>).detail;
      if (!detail) return;
      setItem(detail);
      setVisible(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setVisible(false), 4500);
    };
    window.addEventListener(CART_ADDED_EVENT, onAdded);
    return () => {
      window.removeEventListener(CART_ADDED_EVENT, onAdded);
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-20 z-50 flex justify-center px-4 sm:inset-x-auto sm:right-6 sm:top-24 sm:justify-end"
    >
      {item && (
        <div
          className={
            "pointer-events-auto flex w-full max-w-sm items-center gap-4 rounded-3xl border border-ivoire/15 bg-denim/95 p-3 pr-4 text-ivoire shadow-card backdrop-blur-xl transition-all duration-300 ease-out motion-reduce:transition-none " +
            (visible ? "translate-y-0 opacity-100" : "pointer-events-none -translate-y-3 opacity-0")
          }
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={imageOf(item)} alt="" className="h-16 w-16 shrink-0 rounded-2xl bg-ivoire object-cover" />
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-lilas">
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="m5 12.5 4.5 4.5L19 7.5" />
              </svg>
              Added to your cart
            </p>
            <p className="truncate text-sm font-semibold">{item.name}</p>
            <p className="text-xs text-ivoire/65">{formatPrice(item.unitPrice)}</p>
          </div>
          <div className="flex flex-col items-end gap-1">
            <a href="/panier" className="rounded-full bg-ivoire px-3 py-1.5 text-xs font-semibold text-denim hover:bg-white">
              View cart
            </a>
            <button
              type="button"
              onClick={() => setVisible(false)}
              className="px-1 text-[11px] text-ivoire/60 hover:text-ivoire"
            >
              Keep shopping
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

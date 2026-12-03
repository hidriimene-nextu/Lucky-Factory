"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  addItem,
  cartTotals,
  emptyCart,
  parseCart,
  removeItem,
  serializeCart,
  setQty as setItemQty,
  type Cart,
  type CartItem,
  type CartTotals,
} from "@lf/core/cart";

/** Clé localStorage sous laquelle le panier est persisté. */
export const CART_STORAGE_KEY = "lf-cart";

/**
 * Événement émis à chaque ajout au panier (détail : la ligne ajoutée), pour
 * afficher la notification « Added to your cart » et animer l'icône panier.
 */
export const CART_ADDED_EVENT = "lf-cart-added";

/** Événement interne à l'onglet pour synchroniser plusieurs instances du hook. */
const CART_CHANGE_EVENT = "lf-cart-change";

/** Détail transporté par l'événement interne de changement de panier. */
interface CartChangeDetail {
  /** Identifiant de l'instance émettrice (pour ignorer ses propres événements). */
  source: string;
  /** Nouveau panier. */
  cart: Cart;
}

/** Valeur retournée par `useCart`. */
export interface UseCartResult {
  /** Panier courant (vide tant que `ready` est faux). */
  cart: Cart;
  /** Totaux mémoïsés pour le pays de livraison. */
  totals: CartTotals;
  /** Vrai une fois le panier chargé depuis le stockage (côté client). */
  ready: boolean;
  /** Ajoute une ligne (cumule les quantités si la clé existe). */
  add: (item: CartItem) => void;
  /** Retire la ligne de clé donnée. */
  remove: (key: string) => void;
  /** Fixe la quantité d'une ligne (≤ 0 la retire). */
  setQty: (key: string, qty: number) => void;
  /** Vide le panier. */
  clear: () => void;
}

/** Lit le panier depuis localStorage ; panier vide en cas d'erreur (mode privé…). */
function readStorage(): Cart {
  try {
    return parseCart(window.localStorage.getItem(CART_STORAGE_KEY));
  } catch {
    return emptyCart();
  }
}

/** Écrit le panier dans localStorage ; les erreurs (quota, mode privé) sont ignorées. */
function writeStorage(cart: Cart): void {
  try {
    window.localStorage.setItem(CART_STORAGE_KEY, serializeCart(cart));
  } catch {
    // Stockage indisponible : le panier reste en mémoire pour cette session.
  }
}

/** Compteur pour générer un identifiant unique par instance du hook. */
let instanceCounter = 0;

/**
 * Hook de panier persistant (localStorage), compatible SSR : aucun accès à
 * `window` pendant le rendu ; le panier est chargé après le montage.
 * Synchronise les onglets (événement `storage`) et les instances d'un même
 * onglet (événement `lf-cart-change`).
 */
export function useCart(country: string = "US"): UseCartResult {
  const [cart, setCart] = useState<Cart>(emptyCart);
  const [ready, setReady] = useState(false);
  // Référence vers le panier le plus récent, pour enchaîner les mutations
  // synchrones sans dépendre d'un rendu intermédiaire.
  const cartRef = useRef<Cart>(cart);
  const idRef = useRef<string>("");
  if (idRef.current === "") idRef.current = `cart-${++instanceCounter}`;

  // Chargement initial et abonnement aux événements de synchronisation.
  useEffect(() => {
    const initial = readStorage();
    cartRef.current = initial;
    setCart(initial);
    setReady(true);

    // Synchronisation entre onglets.
    const onStorage = (e: StorageEvent): void => {
      if (e.key !== CART_STORAGE_KEY && e.key !== null) return;
      const next = e.key === null ? emptyCart() : parseCart(e.newValue);
      cartRef.current = next;
      setCart(next);
    };

    // Synchronisation entre instances du même onglet.
    const onChange = (e: Event): void => {
      const detail = (e as CustomEvent<CartChangeDetail>).detail;
      if (!detail || detail.source === idRef.current) return;
      cartRef.current = detail.cart;
      setCart(detail.cart);
    };

    window.addEventListener("storage", onStorage);
    window.addEventListener(CART_CHANGE_EVENT, onChange);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(CART_CHANGE_EVENT, onChange);
    };
  }, []);

  // Applique une transformation, persiste et notifie les autres instances.
  const update = useCallback((fn: (c: Cart) => Cart): void => {
    const next = fn(cartRef.current);
    cartRef.current = next;
    setCart(next);
    writeStorage(next);
    window.dispatchEvent(
      new CustomEvent<CartChangeDetail>(CART_CHANGE_EVENT, {
        detail: { source: idRef.current, cart: next },
      }),
    );
  }, []);

  const add = useCallback(
    (item: CartItem) => {
      update((c) => addItem(c, item));
      try {
        window.dispatchEvent(new CustomEvent<CartItem>(CART_ADDED_EVENT, { detail: item }));
      } catch {
        // Pas de fenêtre (rendu serveur) : rien à notifier.
      }
    },
    [update],
  );
  const remove = useCallback((key: string) => update((c) => removeItem(c, key)), [update]);
  const setQty = useCallback(
    (key: string, qty: number) => update((c) => setItemQty(c, key, qty)),
    [update],
  );
  const clear = useCallback(() => update(() => emptyCart()), [update]);

  // Totaux mémoïsés selon le panier et le pays.
  const totals = useMemo(() => cartTotals(cart, country), [cart, country]);

  return { cart, totals, ready, add, remove, setQty, clear };
}

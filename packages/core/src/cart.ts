import { z } from "zod";
import { shippingCost } from "@lf/core/pricing";
import type { CustomizationRequest, Product } from "@lf/core/schemas";

/** Nature d'une ligne de panier : produit du catalogue ou personnalisation. */
export type CartItemKind = "product" | "customization";

/** Ligne de panier (prix en centimes). */
export interface CartItem {
  /** Clé unique de la ligne : `product:<id>` ou `customization:<id>`. */
  key: string;
  /** Nature de la ligne. */
  kind: CartItemKind;
  /** Identifiant du produit (null pour une personnalisation). */
  productId: string | null;
  /** Identifiant de la demande de personnalisation (null pour un produit). */
  customizationId: string | null;
  /** Libellé affiché. */
  name: string;
  /** Prix unitaire en centimes. */
  unitPrice: number;
  /** Quantité (entier ≥ 1). */
  quantity: number;
  /** Clé d'image à afficher. */
  imageKey: string;
  /**
   * Image directe (facultative) : l'aperçu IA d'un sac personnalisé, affiché
   * dans le panier à la place de l'image générique.
   */
  imageUrl?: string;
  /** Pièce unique : quantité plafonnée à 1. */
  isUnique: boolean;
  /** Slug du produit (lien vers sa fiche depuis le panier). Absent des anciens paniers. */
  slug?: string;
}

/** Panier : liste ordonnée de lignes. */
export interface Cart {
  items: CartItem[];
}

/** Totaux du panier (en centimes). */
export interface CartTotals {
  /** Nombre total d'articles (somme des quantités). */
  count: number;
  /** Sous-total des articles. */
  subtotal: number;
  /** Frais de livraison (0 si panier vide). */
  shipping: number;
  /** Total à payer : sous-total + livraison. */
  total: number;
}

/** Schéma zod de validation d'une ligne de panier. */
const cartItemSchema = z.object({
  key: z.string(),
  kind: z.enum(["product", "customization"]),
  productId: z.string().nullable(),
  customizationId: z.string().nullable(),
  name: z.string(),
  unitPrice: z.number(),
  quantity: z.number(),
  imageKey: z.string(),
  // Seules les URL http(s) ou les chemins du site sont gardés (jamais de data: URI volumineuse).
  imageUrl: z
    .string()
    .max(2048)
    .refine((u) => /^(https?:\/\/|\/)/.test(u))
    .optional()
    .catch(undefined),
  isUnique: z.boolean(),
  slug: z.string().regex(/^[a-z0-9-]{1,200}$/).optional().catch(undefined),
});

/** Schéma zod de validation d'un panier. */
const cartSchema = z.object({ items: z.array(cartItemSchema) });

/** Applique le plafond de quantité d'une ligne (1 pour une pièce unique). */
function capQty(item: CartItem, quantity: number): number {
  return item.isUnique ? Math.min(quantity, 1) : quantity;
}

/** Retourne un nouveau panier vide. */
export function emptyCart(): Cart {
  return { items: [] };
}

/** Convertit un produit du catalogue en ligne de panier (quantité 1). */
export function productToCartItem(p: Product): CartItem {
  return {
    key: `product:${p.id}`,
    kind: "product",
    productId: p.id,
    customizationId: null,
    name: p.name,
    unitPrice: p.price,
    quantity: 1,
    imageKey: p.imageKeys[0] ?? "",
    isUnique: p.isUnique,
    slug: p.slug,
  };
}

/** Convertit une demande de personnalisation en ligne de panier (toujours unique). */
export function customizationToCartItem(r: CustomizationRequest, name: string): CartItem {
  return {
    key: `customization:${r.id}`,
    kind: "customization",
    productId: null,
    customizationId: r.id,
    name,
    unitPrice: r.price,
    quantity: 1,
    imageKey: `custom:${r.id}`,
    isUnique: true,
  };
}

/**
 * Ajoute une ligne au panier. Si la clé existe déjà, les quantités sont
 * cumulées ; une pièce unique reste plafonnée à 1.
 */
export function addItem(cart: Cart, item: CartItem): Cart {
  const existing = cart.items.find((i) => i.key === item.key);
  if (!existing) {
    return { items: [...cart.items, { ...item, quantity: capQty(item, item.quantity) }] };
  }
  return {
    items: cart.items.map((i) =>
      i.key === item.key ? { ...i, quantity: capQty(i, i.quantity + item.quantity) } : { ...i },
    ),
  };
}

/** Retire la ligne de clé donnée (sans effet si absente). */
export function removeItem(cart: Cart, key: string): Cart {
  return { items: cart.items.filter((i) => i.key !== key).map((i) => ({ ...i })) };
}

/**
 * Fixe la quantité d'une ligne (arrondie à l'entier inférieur). Une quantité
 * ≤ 0 retire la ligne ; une pièce unique est plafonnée à 1.
 */
export function setQty(cart: Cart, key: string, qty: number): Cart {
  const q = Math.floor(qty);
  if (!(q > 0)) return removeItem(cart, key);
  return {
    items: cart.items.map((i) => (i.key === key ? { ...i, quantity: capQty(i, q) } : { ...i })),
  };
}

/** Calcule les totaux du panier pour un pays de livraison donné. */
export function cartTotals(cart: Cart, country: string): CartTotals {
  const count = cart.items.reduce((n, i) => n + i.quantity, 0);
  const subtotal = cart.items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
  const shipping = cart.items.length === 0 ? 0 : shippingCost(country, subtotal);
  return { count, subtotal, shipping, total: subtotal + shipping };
}

/** Sérialise le panier en JSON. */
export function serializeCart(cart: Cart): string {
  return JSON.stringify(cart);
}

/**
 * Désérialise un panier. Retourne un panier vide si l'entrée est absente,
 * n'est pas du JSON valide ou ne respecte pas le schéma attendu.
 */
export function parseCart(raw: string | null | undefined): Cart {
  if (raw == null) return emptyCart();
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return emptyCart();
  }
  const result = cartSchema.safeParse(data);
  return result.success ? { items: result.data.items } : emptyCart();
}

/**
 * Page à ouvrir depuis une ligne du panier : la fiche du produit, ou le
 * détail de la création pour un sac personnalisé.
 */
export function cartItemHref(item: CartItem): string | null {
  if (item.kind === "customization") {
    return item.customizationId ? `/profil/creations/${item.customizationId}` : null;
  }
  // Anciens paniers sans slug : la clé d'image est « <slug>-<n> ».
  const slug = item.slug ?? item.imageKey.replace(/-\d+$/, "");
  return slug ? `/boutique/${slug}` : null;
}

/**
 * Outils partagés par les pages de l'espace client (/profil/*) : libellés et
 * couleurs de statut, progression d'une commande, formats.
 */
import { isCustomFlow } from "@lf/core/orders";
import type { CustomizationStatus, Order, OrderStatus } from "@lf/core/schemas";

/** Libellé lisible d'un statut de commande. */
export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending_payment: "Payment pending",
  paid: "Paid",
  awaiting_garment: "Garment awaited",
  garment_received: "Garment received",
  in_production: "In production",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

/** Classes de la pastille de statut (fond sombre). */
export const ORDER_STATUS_TONES: Record<OrderStatus, string> = {
  pending_payment: "bg-amber-400/15 text-amber-200 border-amber-300/30",
  paid: "bg-poudre/15 text-poudre border-poudre/30",
  awaiting_garment: "bg-lilas/15 text-lilas border-lilas/30",
  garment_received: "bg-lilas/15 text-lilas border-lilas/30",
  in_production: "bg-lilas/15 text-lilas border-lilas/30",
  shipped: "bg-sky-400/15 text-sky-200 border-sky-300/30",
  delivered: "bg-emerald-400/15 text-emerald-200 border-emerald-300/30",
  cancelled: "bg-ivoire/10 text-ivoire/60 border-ivoire/20",
};

/**
 * Étape d'une création (sac personnalisé), vue par le client.
 *
 * Une création est d'abord une simple **création enregistrée** : rien ne se
 * passe tant qu'elle n'est pas commandée. L'atelier ne l'examine qu'**après le
 * paiement**, avant toute découpe ; s'il la refuse, le client est remboursé
 * (voir les CGV).
 */
export type CreationPhase = "saved" | "awaiting_payment" | "in_review" | "approved" | "rejected";

export interface CreationPhaseInfo {
  phase: CreationPhase;
  label: string;
  tone: string;
  help: string;
  /** Commande liée, s'il y en a une. */
  orderId?: string;
}

const TONES = {
  saved: "bg-ivoire/10 text-ivoire/80 border-ivoire/25",
  waiting: "bg-amber-400/15 text-amber-200 border-amber-300/30",
  review: "bg-lilas/15 text-lilas border-lilas/30",
  ok: "bg-emerald-400/15 text-emerald-200 border-emerald-300/30",
  ko: "bg-red-400/15 text-red-200 border-red-300/30",
};

/** Calcule l'étape d'une création à partir de son statut atelier et de sa commande éventuelle. */
export function creationPhase(
  status: CustomizationStatus,
  order: { orderId: string; orderStatus: string } | undefined,
): CreationPhaseInfo {
  const ordered = order && order.orderStatus !== "pending_payment";
  if (status === "rejected") {
    return {
      phase: "rejected",
      label: "Not possible",
      tone: TONES.ko,
      help: ordered
        ? "Our workshop can't make this bag from this garment. You'll be fully refunded and your garment returned if you sent it."
        : "Our workshop can't make this bag from this garment. Try another one!",
      orderId: order?.orderId,
    };
  }
  if (!order) {
    return {
      phase: "saved",
      label: "Saved design",
      tone: TONES.saved,
      help: "Not ordered yet. Add it to your cart and check out whenever you like: our workshop reviews every design once it's ordered, before any cutting.",
    };
  }
  if (!ordered) {
    return {
      phase: "awaiting_payment",
      label: "Awaiting payment",
      tone: TONES.waiting,
      help: "Your order hasn't been paid yet. The workshop review starts once payment is confirmed.",
      orderId: order.orderId,
    };
  }
  if (status === "approved" || status === "ordered") {
    return {
      phase: "approved",
      label: "Approved",
      tone: TONES.ok,
      help:
        order.orderStatus === "awaiting_garment"
          ? "Approved by our workshop! Next step: send us your garment — the address is on your order page."
          : `Approved by our workshop. Order status: ${ORDER_STATUS_LABELS[order.orderStatus as OrderStatus] ?? order.orderStatus}.`,
      orderId: order.orderId,
    };
  }
  return {
    phase: "in_review",
    label: "Ordered · in review",
    tone: TONES.review,
    help: "Thanks for your order! A craftsperson is checking your garment and the AI preview before production. We'll e-mail you as soon as it's reviewed.",
    orderId: order.orderId,
  };
}

/** Statuts considérés « en cours » (ni livrés, ni annulés). */
export const ACTIVE_STATUSES: readonly OrderStatus[] = [
  "pending_payment",
  "paid",
  "awaiting_garment",
  "garment_received",
  "in_production",
  "shipped",
];

const STANDARD_STEPS: OrderStatus[] = ["paid", "in_production", "shipped", "delivered"];
const CUSTOM_STEPS: OrderStatus[] = ["paid", "awaiting_garment", "garment_received", "in_production", "shipped", "delivered"];

/** Progression d'une commande : étapes, index courant, pourcentage. */
export function orderProgress(order: Pick<Order, "items" | "status">) {
  const steps = isCustomFlow(order) ? CUSTOM_STEPS : STANDARD_STEPS;
  const index = steps.indexOf(order.status);
  const percent = order.status === "delivered" ? 100 : index < 0 ? 0 : Math.round(((index + 0.5) / steps.length) * 100);
  return { steps: steps.map((s) => ORDER_STATUS_LABELS[s]), index, percent };
}

/** Numéro de commande court affiché au client. */
export function orderNumber(id: string): string {
  return `#${id.slice(0, 8).toUpperCase()}`;
}

/** Date longue en anglais (ex. "28 November 2026"). */
export function formatDate(d: Date | string): string {
  return new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

/** Nombre total d'articles d'une commande. */
export function itemCount(order: Pick<Order, "items">): number {
  return order.items.reduce((n, i) => n + i.quantity, 0);
}

/** Libellé de pays pour une adresse. */
export const COUNTRY_LABELS: Record<string, string> = {
  FR: "France",
  BE: "Belgium",
  DE: "Germany",
  IT: "Italy",
  ES: "Spain",
  NL: "Netherlands",
  LU: "Luxembourg",
  US: "United States",
};

/** Libellés des anses et des détails de personnalisation (pages créations). */
export const HANDLE_LABELS: Record<string, string> = {
  courte: "Short handles",
  longue: "Long handles",
  bandouliere: "Crossbody strap",
  chaine: "Chain",
  chainette: "Small chain",
};

export const DETAIL_LABELS: Record<string, string> = {
  clous: "Silver studs",
  charms: "Lucky charms (star, heart & flower)",
  "chaine-argent": "Decorative silver chain",
  ruban: "Satin ribbon bow",
  "broderie-initiales": "Your initials, embroidered",
  "doublure-satin": "Satin lining",
  "poche-interieure": "Inner pocket",
};

import { ORDER_STATUSES, type Order, type OrderStatus } from "@lf/core/schemas";

/** Options de transition : `custom` indique un parcours de personnalisation. */
export interface TransitionOptions {
  /** Vrai si la commande contient au moins une personnalisation (vêtement client attendu). */
  custom?: boolean;
}

/**
 * Condition d'application d'une transition :
 * - `"any"` : toujours autorisée ;
 * - `"custom"` : uniquement pour un parcours de personnalisation ;
 * - `"standard"` : uniquement pour un parcours standard.
 */
type Flow = "any" | "custom" | "standard";

/**
 * Table déclarative des transitions autorisées : pour chaque statut d'origine,
 * les statuts de destination possibles et la condition de parcours associée.
 * Les statuts `delivered` et `cancelled` sont terminaux.
 */
const TRANSITIONS: Readonly<Record<OrderStatus, Partial<Record<OrderStatus, Flow>>>> = {
  pending_payment: { paid: "any", cancelled: "any" },
  paid: { awaiting_garment: "custom", in_production: "standard", cancelled: "any" },
  awaiting_garment: { garment_received: "any", cancelled: "any" },
  garment_received: { in_production: "any", cancelled: "any" },
  in_production: { shipped: "any", cancelled: "any" },
  shipped: { delivered: "any" },
  delivered: {},
  cancelled: {},
};

/** Indique si une condition de parcours est satisfaite pour les options données. */
function flowMatches(flow: Flow, custom: boolean): boolean {
  if (flow === "any") return true;
  return flow === "custom" ? custom : !custom;
}

/**
 * Indique si une commande peut passer du statut `from` au statut `to`.
 * Une transition vers le même statut est toujours refusée.
 */
export function canTransition(
  from: OrderStatus,
  to: OrderStatus,
  opts: TransitionOptions = {},
): boolean {
  const flow = TRANSITIONS[from]?.[to];
  return flow !== undefined && flowMatches(flow, opts.custom === true);
}

/**
 * Renvoie la liste des statuts atteignables depuis `status`,
 * dans l'ordre de `ORDER_STATUSES`.
 */
export function nextStatuses(status: OrderStatus, opts: TransitionOptions = {}): OrderStatus[] {
  return ORDER_STATUSES.filter((to) => canTransition(status, to, opts));
}

/** Indique si la commande suit le parcours de personnalisation (au moins un article personnalisé). */
export function isCustomFlow(order: Pick<Order, "items">): boolean {
  return order.items.some((item) => item.kind === "customization");
}

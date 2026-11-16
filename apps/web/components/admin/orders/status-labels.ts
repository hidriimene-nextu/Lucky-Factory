import type { OrderStatus } from "@lf/core/schemas";

/** Libellés français des statuts de commande (back-office). */
export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending_payment: "En attente de paiement",
  paid: "Payée",
  awaiting_garment: "Vêtement attendu",
  garment_received: "Vêtement reçu",
  in_production: "En confection",
  shipped: "Expédiée",
  delivered: "Livrée",
  cancelled: "Annulée",
};

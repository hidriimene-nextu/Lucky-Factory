import type { OrderStatus } from "@lf/core/schemas";

/** Order status labels (back-office). */
export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending_payment: "Awaiting payment",
  paid: "Paid",
  awaiting_garment: "Garment awaited",
  garment_received: "Garment received",
  in_production: "In production",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

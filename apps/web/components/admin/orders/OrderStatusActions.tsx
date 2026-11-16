"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { nextStatuses } from "@lf/core/orders";
import type { OrderStatus } from "@lf/core/schemas";
import { Button } from "@lf/ui/components/Button";
import { ORDER_STATUS_LABELS } from "./status-labels";

export interface OrderStatusActionsProps {
  /** Identifiant de la commande. */
  orderId: string;
  /** Statut courant. */
  status: OrderStatus;
  /** Vrai pour un parcours de personnalisation. */
  custom: boolean;
}

/** Boutons de changement de statut d'une commande (aucun pour un statut terminal). */
export function OrderStatusActions({ orderId, status, custom }: OrderStatusActionsProps) {
  const router = useRouter();
  const [pending, setPending] = useState<OrderStatus | null>(null);
  const [error, setError] = useState<string | undefined>();
  const targets = nextStatuses(status, { custom });

  if (targets.length === 0) return null;

  async function change(to: OrderStatus) {
    setPending(to);
    setError(undefined);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ status: to }),
      });
      if (!res.ok) {
        let message = "Le changement de statut a échoué.";
        try {
          const json = (await res.json()) as { error?: unknown };
          if (typeof json?.error === "string") message = json.error;
        } catch {
          // Corps non JSON : message par défaut.
        }
        setError(message);
        return;
      }
      router.refresh();
    } catch {
      setError("Erreur réseau : réessayez.");
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <div className="flex flex-wrap gap-2">
        {targets.map((to) => (
          <Button
            key={to}
            type="button"
            size="sm"
            variant={to === "cancelled" ? "ghost" : "outline"}
            withIcon={false}
            disabled={pending !== null}
            aria-busy={pending === to || undefined}
            onClick={() => change(to)}
          >
            {`Passer à « ${ORDER_STATUS_LABELS[to]} »`}
          </Button>
        ))}
      </div>
      {error && (
        <p role="alert" className="font-body text-xs text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

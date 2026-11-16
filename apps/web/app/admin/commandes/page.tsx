import Link from "next/link";
import { listOrders } from "@lf/db/orders";
import { isCustomFlow } from "@lf/core/orders";
import { formatPrice } from "@lf/ui/product/format";
import { OrderStatusActions } from "../../../components/admin/orders/OrderStatusActions";
import { ORDER_STATUS_LABELS } from "../../../components/admin/orders/status-labels";

// Données toujours fraîches : pas de mise en cache de la liste des commandes.
export const dynamic = "force-dynamic";

const dateFormatter = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short" });

/** Liste des commandes avec actions de changement de statut. */
export default async function AdminOrdersPage() {
  const orders = await listOrders();

  return (
    <main className="mx-auto min-h-screen max-w-6xl bg-ivoire p-6 sm:p-10">
      <header className="mb-8">
        <Link href="/admin" className="font-body text-xs uppercase tracking-[0.2em] text-denim/60 hover:text-denim">
          ← Administration
        </Link>
        <h1 className="mt-1 font-display text-3xl text-denim">Commandes</h1>
      </header>

      {orders.length === 0 ? (
        <p className="font-body text-sm text-denim/70">Aucune commande pour le moment.</p>
      ) : (
        <div className="overflow-x-auto rounded-3xl border border-denim/15 bg-white/60 shadow-soft">
          <table className="w-full border-collapse text-left font-body text-sm text-denim">
            <thead className="bg-denim text-ivoire">
              <tr>
                <th scope="col" className="px-4 py-3 text-xs uppercase tracking-[0.14em]">Référence</th>
                <th scope="col" className="px-4 py-3 text-xs uppercase tracking-[0.14em]">Client</th>
                <th scope="col" className="px-4 py-3 text-xs uppercase tracking-[0.14em]">Date</th>
                <th scope="col" className="px-4 py-3 text-xs uppercase tracking-[0.14em]">Total</th>
                <th scope="col" className="px-4 py-3 text-xs uppercase tracking-[0.14em]">Statut</th>
                <th scope="col" className="px-4 py-3 text-xs uppercase tracking-[0.14em]">Actions</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id} data-order-id={order.id} className="border-t border-denim/10 align-top">
                  <td className="px-4 py-3 font-mono text-xs">{order.id.slice(0, 8).toUpperCase()}</td>
                  <td className="px-4 py-3">
                    <p className="font-medium">{order.customerName ?? "—"}</p>
                    <p className="text-xs text-denim/70">{order.email}</p>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">{dateFormatter.format(order.createdAt)}</td>
                  <td className="whitespace-nowrap px-4 py-3">{formatPrice(order.total)}</td>
                  <td className="px-4 py-3">
                    <span className="inline-flex rounded-full bg-lilas/40 px-3 py-1 text-xs font-semibold text-denim">
                      {ORDER_STATUS_LABELS[order.status]}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <OrderStatusActions orderId={order.id} status={order.status} custom={isCustomFlow(order)} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}

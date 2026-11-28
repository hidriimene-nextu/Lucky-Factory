import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Card } from "@lf/ui/components/Card";
import { PriceTag } from "@lf/ui/product/PriceTag";
import { listOrders } from "@lf/db/orders";
import { getCurrentUser } from "../../lib/auth";
import { LogoutButton } from "./logout-button";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "My account",
  description: "Your Lucky Factory account: profile and order history.",
};

/** Human-readable order status label. */
const STATUS_LABELS: Record<string, string> = {
  pending_payment: "Payment pending",
  paid: "Paid",
  awaiting_garment: "Garment awaited",
  garment_received: "Garment received",
  in_production: "In production",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

/** Profile page: account info and order history. Redirects to /connexion when signed out. */
export default async function ProfilPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/connexion?next=/profil");

  const orders = await listOrders({ userId: user.id });

  return (
    <main className="mx-auto max-w-3xl px-5 pb-24 pt-16 text-ivoire md:pt-24">
      <header className="mb-10 flex flex-wrap items-center justify-between gap-4 border-b border-ivoire/15 pb-8">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-ivoire/60">Lucky Factory</p>
          <h1 className="mt-2 font-display text-4xl tracking-tight md:text-5xl">My account</h1>
        </div>
        <LogoutButton />
      </header>

      <section aria-labelledby="account-info-title" className="mb-10">
        <h2 id="account-info-title" className="mb-4 font-display text-2xl tracking-tight">
          Profile
        </h2>
        <Card className="flex flex-col gap-2 p-6 text-denim">
          <p>
            <span className="font-medium">Name:</span> {user.name ?? "—"}
          </p>
          <p>
            <span className="font-medium">E-mail:</span> {user.email}
          </p>
        </Card>
      </section>

      <section aria-labelledby="order-history-title">
        <h2 id="order-history-title" className="mb-4 font-display text-2xl tracking-tight">
          Order history
        </h2>
        {orders.length === 0 ? (
          <Card className="p-6 text-denim">
            <p>You have no orders yet.</p>
            <Link href="/boutique" className="mt-3 inline-block font-semibold text-denim underline underline-offset-4">
              Discover the shop
            </Link>
          </Card>
        ) : (
          <ul className="flex flex-col gap-4">
            {orders.map((order) => (
              <li key={order.id}>
                <Link href={`/commande/${order.id}`} className="block">
                  <Card interactive className="flex flex-wrap items-center justify-between gap-3 p-5 text-denim">
                    <div>
                      <p className="font-semibold">Order #{order.id.slice(0, 8).toUpperCase()}</p>
                      <p className="text-sm text-denim/70">
                        {STATUS_LABELS[order.status] ?? order.status} ·{" "}
                        {new Date(order.createdAt).toLocaleDateString("en-US")}
                      </p>
                    </div>
                    <PriceTag cents={order.total} className="text-base" />
                  </Card>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}

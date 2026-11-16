import Link from "next/link";
import { listOrders } from "@lf/db/orders";
import { listCustomizationRequests } from "@lf/db/customizations";
import { Card } from "@lf/ui/components/Card";
import { LogoutButton } from "./login/logout-button";

// Données toujours fraîches : pas de mise en cache du tableau de bord.
export const dynamic = "force-dynamic";

/** Tableau de bord de l'administration. */
export default async function AdminPage() {
  const [orders, pending] = await Promise.all([
    listOrders(),
    listCustomizationRequests({ status: "pending_review" }),
  ]);

  const tiles = [
    { label: "Commandes", count: orders.length, href: "/admin/commandes" },
    { label: "Personnalisations à valider", count: pending.length, href: "/admin/personnalisations" },
  ];

  return (
    <main className="mx-auto min-h-screen max-w-4xl bg-ivoire p-6 sm:p-10">
      <header className="mb-8 flex items-center justify-between">
        <div>
          <p className="font-body text-xs uppercase tracking-[0.2em] text-denim/60">Lucky Factory</p>
          <h1 className="font-display text-3xl text-denim">Administration</h1>
        </div>
        <LogoutButton />
      </header>
      <div className="grid gap-5 sm:grid-cols-2">
        {tiles.map((tile) => (
          <Link key={tile.href} href={tile.href} className="block rounded-3xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lilas-deep">
            <Card interactive={false} className="h-full p-6 transition-shadow hover:shadow-card">
              <p className="font-display text-5xl text-denim">{tile.count}</p>{" "}
              <p className="mt-2 font-body text-sm uppercase tracking-[0.14em] text-denim/80">{tile.label}</p>
            </Card>
          </Link>
        ))}
      </div>
    </main>
  );
}

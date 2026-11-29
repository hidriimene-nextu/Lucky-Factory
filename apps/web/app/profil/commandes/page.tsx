import type { Metadata } from "next";
import { listOrders } from "@lf/db/orders";
import { cx } from "@lf/ui/components/cx";
import { OrderCard } from "../../../components/account/OrderCard";
import { EmptyState, PageTitle } from "../../../components/account/ui";
import { requireCurrentUser } from "../../../lib/auth";
import { ACTIVE_STATUSES } from "../../../lib/account";
import { getOrderLineVisuals } from "../../../lib/favorite-candidates";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My orders" };

const FILTERS = [
  { key: "toutes", label: "All" },
  { key: "en-cours", label: "In progress" },
  { key: "livrees", label: "Delivered" },
  { key: "annulees", label: "Cancelled" },
] as const;
type FilterKey = (typeof FILTERS)[number]["key"];

/** Historique des commandes du compte, filtrable par état. */
export default async function MyOrdersPage({ searchParams }: { searchParams: Promise<{ filtre?: string }> }) {
  const user = await requireCurrentUser("/profil/commandes");
  const { filtre } = await searchParams;
  const current: FilterKey = FILTERS.some((f) => f.key === filtre) ? (filtre as FilterKey) : "toutes";
  const [orders, { images, links }] = await Promise.all([listOrders({ userId: user.id }), getOrderLineVisuals(user.id)]);

  const matches = (key: FilterKey) =>
    orders.filter((o) =>
      key === "en-cours"
        ? ACTIVE_STATUSES.includes(o.status)
        : key === "livrees"
          ? o.status === "delivered"
          : key === "annulees"
            ? o.status === "cancelled"
            : true,
    );
  const shown = matches(current);

  return (
    <div>
      <PageTitle title="Orders" subtitle="Track your orders, see their details and their delivery status." />

      {orders.length === 0 ? (
        <EmptyState charm="etoile" title="No orders yet" text="Your first Lucky Factory bag is waiting for you." href="/boutique" cta="Discover the shop" />
      ) : (
        <>
          <nav aria-label="Filter orders" className="mb-6 flex flex-wrap gap-2">
            {FILTERS.map((f) => {
              const n = matches(f.key).length;
              const active = f.key === current;
              return (
                <a
                  key={f.key}
                  href={f.key === "toutes" ? "/profil/commandes" : `/profil/commandes?filtre=${f.key}`}
                  aria-current={active ? "page" : undefined}
                  className={cx(
                    "rounded-full px-4 py-2 text-xs font-semibold transition-colors",
                    active ? "bg-ivoire text-denim" : "border border-ivoire/15 text-ivoire/75 hover:bg-ivoire/10",
                  )}
                >
                  {f.label} <span className="opacity-60">({n})</span>
                </a>
              );
            })}
          </nav>
          {shown.length === 0 ? (
            <p className="rounded-3xl border border-ivoire/10 bg-ivoire/[0.045] p-6 text-sm text-ivoire/65">No orders in this category.</p>
          ) : (
            <ul className="flex flex-col gap-4">
              {shown.map((o) => (
                <li key={o.id}>
                  <OrderCard order={o} images={images} links={links} />
                </li>
              ))}
            </ul>
          )}
        </>
      )}

    </div>
  );
}

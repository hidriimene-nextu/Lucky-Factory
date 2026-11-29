import type { Metadata } from "next";
import { getCustomizationOrderLinks, listCustomizationRequests } from "@lf/db/customizations";
import { listOrders } from "@lf/db/orders";
import { getDefaultAddress } from "@lf/db/addresses";
import { PriceTag } from "@lf/ui/product/PriceTag";
import { FavoritesCount } from "../../components/account/FavoritesCount";
import { OrderCard } from "../../components/account/OrderCard";
import { GhostLink, Panel } from "../../components/account/ui";
import { requireCurrentUser } from "../../lib/auth";
import { ACTIVE_STATUSES, COUNTRY_LABELS, creationPhase } from "../../lib/account";
import { getOrderLineVisuals } from "../../lib/favorite-candidates";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "My account",
  description: "Your Lucky Factory account: orders, creations, favourites, addresses and settings.",
};

function Stat({ label, value, href }: { label: string; value: React.ReactNode; href: string }) {
  return (
    <a href={href} className="group rounded-3xl border border-ivoire/10 bg-ivoire/[0.045] p-5 transition-colors hover:border-lilas/40 hover:bg-ivoire/[0.07]">
      <p className="font-display text-3xl font-bold text-chrome md:text-4xl">{value}</p>
      <p className="mt-1 text-xs uppercase tracking-[0.14em] text-ivoire/55 group-hover:text-ivoire/80">{label}</p>
    </a>
  );
}

/** Greeting adapted to the time of day (server time). */
function greeting(): string {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

/** Tableau de bord de l'espace client. */
export default async function ProfilOverviewPage() {
  const user = await requireCurrentUser("/profil");
  const [orders, creations, address, visuals] = await Promise.all([
    listOrders({ userId: user.id }),
    listCustomizationRequests({ userId: user.id }),
    getDefaultAddress(user.id),
    getOrderLineVisuals(user.id),
  ]);

  const active = orders.filter((o) => ACTIVE_STATUSES.includes(o.status));
  const spent = orders.filter((o) => o.status !== "cancelled" && o.status !== "pending_payment").reduce((n, o) => n + o.total, 0);
  const latest = active[0] ?? orders[0];
  const firstName = user.name?.trim().split(/\s+/)[0];
  const links = await getCustomizationOrderLinks(creations.map((c) => c.id));
  const phases = creations.map((c) => creationPhase(c.status, links.get(c.id)).phase);
  const inReview = phases.filter((p) => p === "in_review").length;
  const saved = phases.filter((p) => p === "saved").length;

  return (
    <div className="flex flex-col gap-8">
      <section aria-labelledby="welcome-title" className="relative overflow-hidden rounded-[2rem] bg-denim px-6 py-8 md:px-10 md:py-10">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/charm-etoile.webp" alt="" aria-hidden="true" className="pointer-events-none absolute -right-4 -top-6 w-32 opacity-90 md:w-44" />
        <h2 id="welcome-title" className="relative font-display text-3xl font-bold italic md:text-4xl">
          {greeting()}{firstName ? `, ${firstName}` : ""}.
        </h2>
        <p className="relative mt-2 max-w-lg text-sm text-ivoire/75">
          {active.length > 0
            ? `You have ${active.length} order${active.length > 1 ? "s" : ""} in progress. Follow every step of your bag's journey here.`
            : "Welcome to your space: follow your orders, your creations and the bags you love."}
        </p>
        <div className="relative mt-6 flex flex-wrap gap-3">
          <a href="/personnaliser" className="rounded-full bg-lilas px-5 py-2.5 text-xs font-semibold text-denim hover:bg-lilas-deep">Create your bag +</a>
          <a href="/boutique" className="rounded-full bg-ivoire px-5 py-2.5 text-xs font-semibold text-denim hover:bg-white">Shop the collection →</a>
        </div>
      </section>

      <section aria-label="Key figures" className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        <Stat label="Orders" value={orders.length} href="/profil/commandes" />
        <Stat label="In progress" value={active.length} href="/profil/commandes?filtre=en-cours" />
        <Stat label="Creations" value={creations.length} href="/profil/creations" />
        <Stat label="Favourites" value={<FavoritesCount />} href="/profil/favoris" />
      </section>

      <section aria-labelledby="latest-title">
        <div className="mb-4 flex items-end justify-between gap-3">
          <h2 id="latest-title" className="font-display text-xl font-bold md:text-2xl">
            {latest && ACTIVE_STATUSES.includes(latest.status) ? "Current order" : "Latest order"}
          </h2>
          {orders.length > 0 && <GhostLink href="/profil/commandes">All orders →</GhostLink>}
        </div>
        {latest ? (
          <OrderCard order={latest} images={visuals.images} links={visuals.links} />
        ) : (
          <Panel className="text-sm text-ivoire/70">
            You haven&apos;t ordered yet.{" "}
            <a href="/boutique" className="font-semibold text-lilas underline underline-offset-4">Discover the shop</a>
          </Panel>
        )}
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <Panel>
          <h2 className="font-display text-lg font-bold">My creations</h2>
          <p className="mt-2 text-sm text-ivoire/65">
            {creations.length === 0
              ? "Turn a garment you love into a one-of-a-kind bag."
              : inReview > 0
                ? `${inReview} ordered project${inReview > 1 ? "s are" : " is"} being reviewed by our workshop.`
                : saved > 0
                  ? `${saved} saved design${saved > 1 ? "s" : ""} not ordered yet.`
                  : `${creations.length} project${creations.length > 1 ? "s" : ""} so far.`}
          </p>
          <div className="mt-4">
            <GhostLink href={creations.length ? "/profil/creations" : "/personnaliser"}>
              {creations.length ? "See my creations →" : "Start a creation ✦"}
            </GhostLink>
          </div>
        </Panel>

        <Panel>
          <h2 className="font-display text-lg font-bold">Default address</h2>
          {address ? (
            <address className="mt-2 text-sm not-italic leading-relaxed text-ivoire/75">
              {address.fullName}
              <br />
              {address.line1}
              {address.line2 ? `, ${address.line2}` : ""}
              <br />
              {address.postalCode} {address.city}, {COUNTRY_LABELS[address.country] ?? address.country}
            </address>
          ) : (
            <p className="mt-2 text-sm text-ivoire/65">Save an address to check out faster.</p>
          )}
          <div className="mt-4">
            <GhostLink href="/profil/adresses">{address ? "Manage addresses →" : "Add an address +"}</GhostLink>
          </div>
        </Panel>
      </div>

      {spent > 0 && (
        <p className="text-center text-xs text-ivoire/45">
          Thank you: you&apos;ve given a second life to {orders.filter((o) => o.status !== "cancelled" && o.status !== "pending_payment").reduce((n, o) => n + o.items.reduce((m, i) => m + i.quantity, 0), 0)} garment(s) with us, for a total of{" "}
          <PriceTag cents={spent} className="inline text-xs text-ivoire/60" />.
        </p>
      )}
    </div>
  );
}

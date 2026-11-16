import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getOrder } from "@lf/db/orders";
import { isCustomFlow } from "@lf/core/orders";
import { formatPrice } from "@lf/ui/product/format";
import { Card } from "@lf/ui/components/Card";
import { Button } from "@lf/ui/components/Button";
import { OrderTimeline } from "./OrderTimeline";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Votre commande" };

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ paiement?: string | string[] }>;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Adresse de l'atelier pour l'envoi du vêtement client. */
const ATELIER_ADDRESS = "Lucky Factory – Atelier, Bordeaux";

export default async function OrderPage({ params, searchParams }: PageProps) {
  const [{ id }, search] = await Promise.all([params, searchParams]);
  if (!UUID_RE.test(id)) notFound();

  const order = await getOrder(id);
  if (!order) notFound();

  const reference = order.id.slice(0, 8).toUpperCase();
  const custom = isCustomFlow(order);
  const pending = order.status === "pending_payment";
  const cancelled = order.status === "cancelled";
  const paymentOk = search?.paiement === "ok";

  return (
    <main className="mx-auto max-w-4xl px-6 py-12 lg:py-20">
      {paymentOk && (
        <div
          role="status"
          className="mb-8 flex items-center gap-3 rounded-2xl border border-denim/20 bg-lilas/30 px-5 py-4 font-body text-sm text-denim shadow-soft"
        >
          <span aria-hidden="true" className="flex h-7 w-7 items-center justify-center rounded-full bg-denim text-ivoire">
            ✓
          </span>
          <span>
            <strong className="font-semibold">Paiement confirmé</strong> — un e-mail récapitulatif vous a été envoyé.
          </span>
        </div>
      )}

      <header className="mb-10 text-center">
        <p className="font-body text-xs uppercase tracking-[0.28em] text-denim/60">
          Commande n° <span className="font-semibold text-denim">{reference}</span>
        </p>
        <h1 className="mt-3 font-display text-4xl leading-tight text-denim lg:text-5xl">
          {pending ? "Commande en attente de paiement" : "Merci pour votre commande !"}
        </h1>
        <p className="mx-auto mt-4 max-w-xl font-body text-base leading-relaxed text-denim/80">
          {pending
            ? "Votre commande sera confirmée dès réception de votre paiement."
            : "Chaque pièce Lucky Factory est façonnée avec soin dans notre atelier. Suivez ici chaque étape de sa fabrication."}
        </p>
      </header>

      {!pending && !cancelled && (
        <Card className="mb-8 p-6 lg:p-8">
          <h2 className="mb-6 font-display text-xl text-denim">Suivi de commande</h2>
          <OrderTimeline status={order.status} custom={custom} />
        </Card>
      )}

      {cancelled && (
        <Card className="mb-8 p-6 font-body text-sm text-denim">
          Cette commande a été annulée. Pour toute question, contactez-nous.
        </Card>
      )}

      {order.status === "awaiting_garment" && (
        <section
          aria-labelledby="garment-title"
          className="mb-8 rounded-3xl border border-denim/20 bg-poudre/30 p-6 shadow-soft lg:p-8"
        >
          <h2 id="garment-title" className="font-display text-xl text-denim">
            Envoyez-nous votre vêtement
          </h2>
          <p className="mt-3 font-body text-sm leading-relaxed text-denim/85">
            Pour donner vie à votre sac personnalisé, expédiez votre vêtement à l&apos;adresse suivante :
          </p>
          <address className="mt-4 rounded-2xl bg-white/80 px-5 py-4 font-body text-base not-italic text-denim">
            {ATELIER_ADDRESS}
          </address>
          <p className="mt-4 font-body text-sm text-denim/85">
            Indiquez la référence{" "}
            <span className="rounded-md bg-denim px-2 py-0.5 font-semibold tracking-wider text-ivoire">{reference}</span>{" "}
            sur votre colis afin que nous puissions l&apos;associer à votre commande.
          </p>
        </section>
      )}

      <Card className="mb-10 p-6 lg:p-8">
        <h2 className="mb-6 font-display text-xl text-denim">Récapitulatif</h2>
        <ul className="divide-y divide-argent/70">
          {order.items.map((item) => (
            <li key={item.id} className="flex items-baseline justify-between gap-4 py-3 font-body text-sm text-denim">
              <span>
                {item.name} <span className="text-denim/60">× {item.quantity}</span>
              </span>
              <span className="tabular-nums">{formatPrice(item.unitPrice * item.quantity)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-4 space-y-2 border-t border-argent/70 pt-4 font-body text-sm text-denim">
          <div className="flex justify-between">
            <dt className="text-denim/70">Sous-total</dt>
            <dd className="tabular-nums">{formatPrice(order.subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-denim/70">Livraison</dt>
            <dd className="tabular-nums">{order.shipping === 0 ? "Offerte" : formatPrice(order.shipping)}</dd>
          </div>
          <div className="flex justify-between border-t border-argent/70 pt-3 text-base font-semibold">
            <dt>Total</dt>
            <dd className="tabular-nums">{formatPrice(order.total)}</dd>
          </div>
        </dl>
      </Card>

      <div className="text-center">
        <Button href="/boutique" variant="outline">
          Retour à la boutique
        </Button>
      </div>
    </main>
  );
}

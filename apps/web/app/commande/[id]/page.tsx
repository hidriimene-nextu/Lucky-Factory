import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getOrder } from "@lf/db/orders";
import { listProducts } from "@lf/db/catalog";
import { getCustomizationRequest } from "@lf/db/customizations";
import { getImage } from "../../../lib/images";
import { isCustomFlow } from "@lf/core/orders";
import { formatPrice } from "@lf/ui/product/format";
import { Card } from "@lf/ui/components/Card";
import { Button } from "@lf/ui/components/Button";
import { OrderTimeline } from "./OrderTimeline";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Your order" };

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ paiement?: string | string[] }>;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Workshop address for sending in the customer's garment. */
const ATELIER_ADDRESS = "Lucky Factory – Workshop, Boston";

export default async function OrderPage({ params, searchParams }: PageProps) {
  const [{ id }, search] = await Promise.all([params, searchParams]);
  if (!UUID_RE.test(id)) notFound();

  const order = await getOrder(id);
  if (!order) notFound();

  // Vignette et lien de chaque article : fiche produit, ou détail de la création.
  const products = new Map((await listProducts().catch(() => [])).map((p) => [p.id, p]));
  const lines = await Promise.all(
    order.items.map(async (item) => {
      if (item.kind === "product") {
        const p = item.productId ? products.get(item.productId) : undefined;
        return { item, href: p ? `/boutique/${p.slug}` : null, image: p ? getImage(p.slug).src : null };
      }
      const c = item.customizationId ? await getCustomizationRequest(item.customizationId).catch(() => null) : null;
      return {
        item,
        href: item.customizationId ? `/profil/creations/${item.customizationId}` : null,
        image: c ? (c.previewUrl ?? c.imageUrl) : null,
      };
    }),
  );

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
          className="mb-8 flex items-center gap-3 rounded-2xl border border-denim/20 bg-lilas/90 px-5 py-4 font-body text-sm text-denim shadow-soft"
        >
          <span aria-hidden="true" className="flex h-7 w-7 items-center justify-center rounded-full bg-denim text-ivoire">
            ✓
          </span>
          <span>
            <strong className="font-semibold">Payment confirmed</strong> — a confirmation e-mail has been sent to you.
          </span>
        </div>
      )}

      <header className="mb-10 text-center">
        <p className="font-body text-xs uppercase tracking-[0.28em] text-ivoire/60">
          Order no. <span className="font-semibold text-ivoire">{reference}</span>
        </p>
        <h1 className="mt-3 font-display text-4xl leading-tight text-ivoire lg:text-5xl">
          {pending ? "Order awaiting payment" : "Thank you for your order!"}
        </h1>
        <p className="mx-auto mt-4 max-w-xl font-body text-base leading-relaxed text-ivoire/80">
          {pending
            ? "Your order will be confirmed as soon as your payment is received."
            : "Every Lucky Factory piece is carefully shaped in our workshop. Follow each step of its making here."}
        </p>
      </header>

      {!pending && !cancelled && (
        <Card className="mb-8 p-6 lg:p-8">
          <h2 className="mb-6 font-display text-xl text-denim">Order tracking</h2>
          <OrderTimeline status={order.status} custom={custom} />
        </Card>
      )}

      {cancelled && (
        <Card className="mb-8 p-6 font-body text-sm text-denim">
          This order has been cancelled. For any questions, please contact us.
        </Card>
      )}

      {order.status === "awaiting_garment" && (
        <section
          aria-labelledby="garment-title"
          className="mb-8 rounded-3xl border border-ivoire/15 bg-brume/50 p-6 shadow-soft lg:p-8"
        >
          <h2 id="garment-title" className="font-display text-xl text-ivoire">
            Send us your garment
          </h2>
          <p className="mt-3 font-body text-sm leading-relaxed text-ivoire/80">
            To bring your customised bag to life, ship your garment to the following address:
          </p>
          <address className="mt-4 rounded-2xl bg-white px-5 py-4 font-body text-base not-italic text-denim">
            {ATELIER_ADDRESS}
          </address>
          <p className="mt-4 font-body text-sm text-ivoire/80">
            Please write the reference{" "}
            <span className="rounded-md bg-lilas-deep px-2 py-0.5 font-semibold tracking-wider text-ivoire">{reference}</span>{" "}
            on your parcel so we can match it to your order.
          </p>
        </section>
      )}

      <Card className="mb-10 p-6 lg:p-8">
        <h2 className="mb-6 font-display text-xl text-denim">Summary</h2>
        <ul className="divide-y divide-argent/70">
          {lines.map(({ item, href, image }) => (
            <li key={item.id} className="flex items-center justify-between gap-4 py-3 font-body text-sm text-denim">
              <span className="flex min-w-0 items-center gap-3">
                {image && (
                  <a href={href ?? undefined} aria-label={`See ${item.name}`} className="shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={image} alt="" className="h-14 w-12 rounded-lg bg-poudre/40 object-cover transition-opacity hover:opacity-85" />
                  </a>
                )}
                <span>
                  {href ? (
                    <a href={href} className="underline-offset-4 hover:underline">
                      {item.name}
                    </a>
                  ) : (
                    item.name
                  )}{" "}
                  <span className="text-denim/60">× {item.quantity}</span>
                </span>
              </span>
              <span className="tabular-nums">{formatPrice(item.unitPrice * item.quantity)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-4 space-y-2 border-t border-argent/70 pt-4 font-body text-sm text-denim">
          <div className="flex justify-between">
            <dt className="text-denim/70">Subtotal</dt>
            <dd className="tabular-nums">{formatPrice(order.subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-denim/70">Shipping</dt>
            <dd className="tabular-nums">{order.shipping === 0 ? "Free" : formatPrice(order.shipping)}</dd>
          </div>
          <div className="flex justify-between border-t border-argent/70 pt-3 text-base font-semibold">
            <dt>Total</dt>
            <dd className="tabular-nums">{formatPrice(order.total)}</dd>
          </div>
        </dl>
      </Card>

      <div className="text-center">
        <Button href="/boutique" variant="outline" className="!border-ivoire/30 !bg-transparent !text-ivoire">
          Back to the shop
        </Button>
      </div>
    </main>
  );
}

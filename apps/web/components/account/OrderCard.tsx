import type { Order } from "@lf/core/schemas";
import { PriceTag } from "@lf/ui/product/PriceTag";
import { ORDER_STATUS_LABELS, ORDER_STATUS_TONES, formatDate, itemCount, orderNumber, orderProgress } from "../../lib/account";
import { Panel, StatusPill } from "./ui";

export interface OrderCardProps {
  order: Order;
  /** Vignette par id de produit ou de personnalisation. */
  images: Record<string, string>;
  /** Lien par id de produit (fiche) ou de personnalisation (page de la création). */
  links?: Record<string, string>;
  /** Afficher la barre de progression (commandes en cours). */
  showProgress?: boolean;
}

/** Carte d'une commande : numéro, date, statut, vignettes, total, suivi. */
export function OrderCard({ order, images, links = {}, showProgress = true }: OrderCardProps) {
  const progress = orderProgress(order);
  const active = order.status !== "delivered" && order.status !== "cancelled";
  const thumbs = order.items.slice(0, 4);
  return (
    <Panel as="article" className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-display text-lg font-semibold">Order {orderNumber(order.id)}</p>
          <p className="text-xs text-ivoire/55">
            {formatDate(order.createdAt)} · {itemCount(order)} item{itemCount(order) > 1 ? "s" : ""}
          </p>
        </div>
        <StatusPill label={ORDER_STATUS_LABELS[order.status]} tone={ORDER_STATUS_TONES[order.status]} />
      </div>

      <ul className="flex flex-wrap gap-3">
        {thumbs.map((item) => {
          const ref = item.productId ?? item.customizationId ?? "";
          const src = images[ref];
          const href = links[ref];
          const custom = item.kind === "customization";
          const body = (
            <>
              {src ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={src} alt="" className={custom ? "h-14 w-12 rounded-xl bg-ivoire object-cover" : "h-12 w-12 rounded-xl object-cover"} />
              ) : (
                <span aria-hidden="true" className="flex h-12 w-12 items-center justify-center rounded-xl bg-lilas/15 text-lg text-lilas">✦</span>
              )}
              <span className="flex flex-col">
                <span className="max-w-[12rem] truncate text-sm font-medium">{item.name}</span>
                {custom && <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-lilas">✦ Your design</span>}
                <span className="text-xs text-ivoire/55">
                  Qty {item.quantity} · <PriceTag cents={item.unitPrice} className="inline text-xs" />
                </span>
              </span>
            </>
          );
          return (
            <li key={item.id}>
              {href ? (
                <a
                  href={href}
                  className="flex items-center gap-3 rounded-2xl border border-ivoire/10 bg-nuit/40 p-2 pr-4 transition-colors hover:border-lilas/40 hover:bg-nuit/60"
                >
                  {body}
                </a>
              ) : (
                <div className="flex items-center gap-3 rounded-2xl border border-ivoire/10 bg-nuit/40 p-2 pr-4">{body}</div>
              )}
            </li>
          );
        })}
        {order.items.length > thumbs.length && (
          <li className="flex items-center px-2 text-xs text-ivoire/55">+{order.items.length - thumbs.length} more</li>
        )}
      </ul>

      {showProgress && active && progress.index >= 0 && (
        <div>
          <div className="mb-2 flex justify-between text-[11px] uppercase tracking-[0.12em] text-ivoire/50">
            <span>{progress.steps[progress.index]}</span>
            <span>Next: {progress.steps[progress.index + 1] ?? "—"}</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-ivoire/10" role="progressbar" aria-valuenow={progress.percent} aria-valuemin={0} aria-valuemax={100} aria-label="Order progress">
            <div className="h-full rounded-full bg-gradient-to-r from-lilas to-poudre" style={{ width: `${progress.percent}%` }} />
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ivoire/10 pt-4">
        <p className="text-sm text-ivoire/70">
          Total <PriceTag cents={order.total} className="ml-1 inline font-semibold text-ivoire" />
        </p>
        <div className="flex flex-wrap gap-2">
          <a href={`/commande/${order.id}`} className="rounded-full bg-ivoire px-4 py-2 text-xs font-semibold text-denim transition-opacity hover:opacity-90">
            {active ? "Track order →" : "View details →"}
          </a>
        </div>
      </div>
    </Panel>
  );
}

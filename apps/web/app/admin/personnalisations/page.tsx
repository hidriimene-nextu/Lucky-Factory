import Link from "next/link";
import { DETAIL_LABELS, HANDLE_LABELS } from "../../../lib/account";
import { getCustomizationOrderLinks, listCustomizationRequests } from "@lf/db/customizations";
import { CUSTOMIZATION_STATUSES, type CustomizationStatus } from "@lf/core/schemas";
import { formatPrice, MATERIAL_LABELS } from "@lf/ui/product/format";
import { Card } from "@lf/ui/components/Card";
import { ReviewActions } from "../../../components/admin/customizations/ReviewActions";

// Données toujours fraîches.
export const dynamic = "force-dynamic";

const STATUS_LABELS: Record<CustomizationStatus, string> = {
  pending_review: "Pending review",
  approved: "Approved",
  rejected: "Rejected",
  ordered: "Ordered",
};

const STATUS_STYLES: Record<CustomizationStatus, string> = {
  pending_review: "bg-lilas text-denim",
  approved: "bg-denim text-ivoire",
  rejected: "bg-poudre text-denim",
  ordered: "bg-argent text-denim",
};

const FILTERS: Array<{ label: string; status?: CustomizationStatus }> = [
  { label: "All" },
  { label: "Pending review", status: "pending_review" },
  { label: "Approved", status: "approved" },
  { label: "Rejected", status: "rejected" },
  { label: "Ordered", status: "ordered" },
];

const ETAT_LABELS: Record<string, string> = {
  excellent: "excellent",
  bon: "good",
  use: "worn",
  abime: "damaged",
};

function isStatus(value: string | undefined): value is CustomizationStatus {
  return !!value && (CUSTOMIZATION_STATUSES as readonly string[]).includes(value);
}

/** Back-office : liste et revue des demandes de personnalisation. */
export default async function AdminCustomizationsPage({
  searchParams,
}: {
  searchParams: Promise<{ statut?: string }>;
}) {
  const { statut } = await searchParams;
  const active = isStatus(statut) ? statut : undefined;
  const requests = await listCustomizationRequests(active ? { status: active } : undefined);
  // Une création n'est à examiner en priorité qu'une fois commandée et payée.
  const links = await getCustomizationOrderLinks(requests.map((r) => r.id));

  return (
    <main className="mx-auto min-h-screen max-w-5xl bg-ivoire p-6 sm:p-10">
      <header className="mb-6">
        <Link href="/admin" className="font-body text-xs uppercase tracking-[0.2em] text-denim/60 hover:text-denim">
          ← Admin
        </Link>
        <h1 className="mt-2 font-display text-3xl text-denim">Customizations</h1>
      </header>

      <nav aria-label="Filter by status" className="mb-8">
        <ul className="flex flex-wrap gap-2">
          {FILTERS.map((f) => {
            const current = f.status === active;
            const href = f.status ? `/admin/personnalisations?statut=${f.status}` : "/admin/personnalisations";
            return (
              <li key={f.label}>
                <Link
                  href={href}
                  aria-current={current ? "page" : undefined}
                  className={
                    "inline-flex h-9 items-center rounded-full border px-4 font-body text-xs tracking-wide transition-colors " +
                    (current
                      ? "border-denim bg-denim text-ivoire"
                      : "border-argent bg-white/70 text-denim hover:border-denim")
                  }
                >
                  {f.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {requests.length === 0 ? (
        <p className="font-body text-sm text-denim/70">No requests for this filter.</p>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {requests.map((r) => {
            const material = MATERIAL_LABELS[r.analysis.matiere] ?? r.analysis.matiere;
            return (
              <article key={r.id}>
                <Card className="h-full">
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-display text-xl text-denim">{formatPrice(r.price)}</p>
                    <span
                      className={
                        "inline-flex items-center rounded-full px-3 py-1 font-body text-[10px] font-semibold uppercase tracking-[0.16em] " +
                        STATUS_STYLES[r.status]
                      }
                    >
                      {STATUS_LABELS[r.status]}
                    </span>
                  </div>
                  {(() => {
                    const link = links.get(r.id);
                    const paid = link && link.orderStatus !== "pending_payment";
                    return (
                      <p className="mt-2 font-body text-xs text-denim/70">
                        {paid ? (
                          <Link href={`/admin/commandes`} className="font-semibold text-denim underline underline-offset-2">
                            Paid order #{link!.orderId.slice(0, 8).toUpperCase()}
                          </Link>
                        ) : link ? (
                          "Order awaiting payment"
                        ) : (
                          "Saved by the customer — not ordered yet"
                        )}
                      </p>
                    );
                  })()}

                  <div className="mt-4 flex gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={r.imageUrl}
                      alt={`Garment sent (${material.toLowerCase()})`}
                      className="h-32 w-32 rounded-2xl border border-argent/70 object-cover"
                    />
                    {r.previewUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={r.previewUrl}
                        alt="Preview of the customised bag"
                        className="h-32 w-32 rounded-2xl border border-argent/70 object-cover"
                      />
                    )}
                  </div>

                  <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 font-body text-sm text-denim">
                    <dt className="text-denim/60">Material</dt>
                    <dd>{material.toLowerCase()}</dd>
                    <dt className="text-denim/60">Condition</dt>
                    <dd>{ETAT_LABELS[r.analysis.etat] ?? r.analysis.etat}</dd>
                    <dt className="text-denim/60">Options</dt>
                    <dd>
                      {HANDLE_LABELS[r.options.anses] ?? r.options.anses}
                      {r.options.details.length > 0
                        ? ` · ${r.options.details
                            .map((d) =>
                              d === "broderie-initiales" && r.options.initiales
                                ? `${DETAIL_LABELS[d]} (${r.options.initiales})`
                                : (DETAIL_LABELS[d] ?? d),
                            )
                            .join(", ")}`
                        : ""}
                    </dd>
                    <dt className="text-denim/60">Reason</dt>
                    <dd>{r.analysis.raison}</dd>
                    {(r.analysis.logo || r.analysis.motif_marque) && (
                      <>
                        <dt className="text-denim/60">Brand</dt>
                        <dd className="font-semibold text-red-700">
                          {r.analysis.motif_marque
                            ? "Brand pattern: do not make"
                            : "Logo spotted: leave it off the bag"}
                          {r.analysis.marque ? ` (${r.analysis.marque})` : ""}
                        </dd>
                      </>
                    )}
                    {r.reviewNote && (
                      <>
                        <dt className="text-denim/60">Note</dt>
                        <dd>{r.reviewNote}</dd>
                      </>
                    )}
                  </dl>
                  <p className="mt-3 font-body text-xs text-denim/50">
                    Received on {r.createdAt.toLocaleDateString("en-GB")}
                  </p>

                  {r.status === "pending_review" && <ReviewActions id={r.id} />}
                </Card>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}

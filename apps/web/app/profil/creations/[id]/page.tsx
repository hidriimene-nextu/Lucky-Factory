import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MIN_CUSTOM_PRICE } from "@lf/core/pricing";
import { listBagModels } from "@lf/db/catalog";
import { getCustomizationOrderLinks, listCustomizationRequests } from "@lf/db/customizations";
import { MATERIAL_LABELS } from "@lf/ui/product/format";
import { PriceTag } from "@lf/ui/product/PriceTag";
import { SavedCreationActions } from "../../../../components/account/SavedCreationActions";
import { Panel, StatusPill } from "../../../../components/account/ui";
import { requireCurrentUser } from "../../../../lib/auth";
import { DETAIL_LABELS, HANDLE_LABELS, creationPhase, formatDate } from "../../../../lib/account";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My creation" };

const CONDITION_LABELS: Record<string, string> = {
  excellent: "Excellent",
  bon: "Good",
  use: "Worn",
  abime: "Damaged",
};

interface PageProps {
  params: Promise<{ id: string }>;
}

/**
 * Détail d'une création (sac personnalisé) : grand aperçu, photo du vêtement,
 * options, analyse du tissu, prix et avancement. Accessible depuis le panier,
 * « My creations » et le suivi de commande. Réservé à son auteur.
 */
export default async function CreationDetailPage({ params }: PageProps) {
  const { id } = await params;
  const user = await requireCurrentUser(`/profil/creations/${id}`);
  // Uniquement les créations du compte (créées connecté ou présentes dans ses commandes).
  const creation = (await listCustomizationRequests({ userId: user.id })).find((c) => c.id === id);
  if (!creation) notFound();

  const [models, links] = await Promise.all([listBagModels(), getCustomizationOrderLinks([creation.id])]);
  const modelName = models.find((m) => m.id === creation.bagModelId)?.name ?? "Custom bag";
  const st = creationPhase(creation.status, links.get(creation.id));
  const price = st.orderId ? creation.price : Math.max(creation.price, MIN_CUSTOM_PRICE);
  const a = creation.analysis;

  return (
    <div className="flex flex-col gap-6">
      <a href="/profil/creations" className="w-fit text-xs font-semibold text-ivoire/60 hover:text-ivoire">
        ← My creations
      </a>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
        <div className="flex flex-col gap-4">
          <div className="overflow-hidden rounded-[2rem] bg-ivoire shadow-card">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={creation.previewUrl ?? creation.imageUrl}
              alt={creation.previewUrl ? `AI preview of your custom ${modelName}` : "Photo of your garment"}
              className="aspect-[4/5] w-full object-cover"
            />
          </div>
          {creation.previewUrl && (
            <figure className="flex items-center gap-4 rounded-3xl border border-ivoire/10 bg-ivoire/[0.045] p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={creation.imageUrl} alt="Your garment" className="h-20 w-20 rounded-2xl object-cover" />
              <figcaption className="text-sm text-ivoire/70">
                <span className="block font-semibold text-ivoire">The garment you sent</span>
                It becomes your bag: the preview above is indicative, the final piece depends on the fabric.
              </figcaption>
            </figure>
          )}
        </div>

        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-3">
            <StatusPill label={st.label} tone={st.tone} />
            <h2 className="font-display text-3xl font-bold italic md:text-4xl">Custom {modelName}</h2>
            <PriceTag cents={price} className="text-2xl" />
            <p className="text-sm text-ivoire/70">{st.help}</p>
          </div>

          {st.phase === "saved" && (
            <SavedCreationActions id={creation.id} name={`Custom bag – ${modelName}`} price={price} imageUrl={creation.previewUrl} />
          )}
          {st.orderId && (
            <a href={`/commande/${st.orderId}`} className="w-fit rounded-full bg-ivoire px-5 py-2.5 text-sm font-semibold text-denim hover:bg-white">
              Track the order →
            </a>
          )}

          <Panel>
            <h3 className="mb-4 font-display text-lg font-bold">Your choices</h3>
            <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
              <dt className="text-ivoire/50">Model</dt>
              <dd>{modelName}</dd>
              <dt className="text-ivoire/50">Handles</dt>
              <dd>{HANDLE_LABELS[creation.options.anses] ?? creation.options.anses}</dd>
              <dt className="text-ivoire/50">Finishes</dt>
              <dd>
                {creation.options.details.length > 0
                  ? creation.options.details.map((d) => (d === "broderie-initiales" && creation.options.initiales ? `${DETAIL_LABELS[d]} (${creation.options.initiales})` : (DETAIL_LABELS[d] ?? d))).join(", ")
                  : "None"}
              </dd>
            </dl>
          </Panel>

          <Panel>
            <h3 className="mb-4 font-display text-lg font-bold">The fabric</h3>
            <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
              <dt className="text-ivoire/50">Material</dt>
              <dd>{MATERIAL_LABELS[a.matiere] ?? a.matiere}</dd>
              <dt className="text-ivoire/50">Colors</dt>
              <dd className="capitalize">{a.couleurs.join(", ")}</dd>
              <dt className="text-ivoire/50">Condition</dt>
              <dd>{CONDITION_LABELS[a.etat] ?? a.etat}</dd>
            </dl>
            <p className="mt-4 text-sm leading-relaxed text-ivoire/70">{a.raison}</p>
            {a.logo && (
              <p className="mt-3 rounded-2xl bg-lilas/10 px-4 py-3 text-xs text-ivoire/80">
                A logo or brand mark was spotted on your garment: we never reproduce it, that part is left out of your bag.
              </p>
            )}
          </Panel>

          {creation.reviewNote && (
            <blockquote className="rounded-2xl border-l-2 border-lilas bg-lilas/10 px-4 py-3 text-sm text-ivoire/85">
              <span className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.16em] text-lilas">Workshop note</span>
              {creation.reviewNote}
            </blockquote>
          )}

          <p className="text-xs text-ivoire/45">Created on {formatDate(creation.createdAt)}</p>
        </div>
      </div>
    </div>
  );
}

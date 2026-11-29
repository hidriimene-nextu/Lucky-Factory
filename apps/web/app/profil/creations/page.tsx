import type { Metadata } from "next";
import { listBagModels } from "@lf/db/catalog";
import { getCustomizationOrderLinks, listCustomizationRequests } from "@lf/db/customizations";
import { MIN_CUSTOM_PRICE } from "@lf/core/pricing";
import { MATERIAL_LABELS } from "@lf/ui/product/format";
import { PriceTag } from "@lf/ui/product/PriceTag";
import { EmptyState, GhostLink, PageTitle, Panel, StatusPill } from "../../../components/account/ui";
import { requireCurrentUser } from "../../../lib/auth";
import { creationPhase, formatDate } from "../../../lib/account";
import { SavedCreationActions } from "../../../components/account/SavedCreationActions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My creations" };

const HANDLE_LABELS: Record<string, string> = {
  courte: "Short handles",
  longue: "Long handles",
  bandouliere: "Crossbody strap",
  chaine: "Chain",
  chainette: "Small chain",
};

const DETAIL_LABELS: Record<string, string> = {
  "doublure-satin": "Satin lining",
  clous: "Decorative studs",
  "broderie-initiales": "Embroidered initials",
  "chaine-argent": "Silver chain",
  "poche-interieure": "Inner pocket",
};

/** Demandes de sac personnalisé du compte, avec aperçu, statut et réponse de l'atelier. */
export default async function MyCreationsPage() {
  const user = await requireCurrentUser("/profil/creations");
  const [creations, models] = await Promise.all([listCustomizationRequests({ userId: user.id }), listBagModels()]);
  const modelName = new Map(models.map((m) => [m.id, m.name]));
  const links = await getCustomizationOrderLinks(creations.map((c) => c.id));

  return (
    <div>
      <PageTitle
        title="My creations"
        subtitle="Your made-to-measure bags. Designs are saved here until you order them; a craftsperson then reviews each one before cutting."
        action={creations.length > 0 ? <GhostLink href="/personnaliser">New creation ✦</GhostLink> : undefined}
      />
      {creations.length === 0 ? (
        <EmptyState
          charm="fleur"
          title="No creations yet"
          text="Send us a photo of a garment you love: our AI analyses the fabric and shows you a preview of your future bag."
          href="/personnaliser"
          cta="Create your bag"
        />
      ) : (
        <ul className="grid gap-4 lg:grid-cols-2">
          {creations.map((c) => {
            const st = creationPhase(c.status, links.get(c.id));
            const name = `Custom bag – ${modelName.get(c.bagModelId) ?? "Lucky Factory"}`;
            const visual = c.previewUrl ?? c.imageUrl;
            return (
              <Panel as="li" key={c.id} className="flex flex-col gap-4">
                <div className="flex gap-4">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={visual} alt={c.previewUrl ? "AI preview of the bag" : "Photo of the garment"} className="h-28 w-28 shrink-0 rounded-2xl bg-nuit/50 object-cover" />
                  <div className="flex min-w-0 flex-col gap-1.5">
                    <StatusPill label={st.label} tone={st.tone} />
                    <p className="font-display text-lg font-semibold">{modelName.get(c.bagModelId) ?? "Custom bag"}</p>
                    <p className="text-xs text-ivoire/60">
                      {MATERIAL_LABELS[c.analysis.matiere] ?? c.analysis.matiere} · {c.analysis.couleurs.join(", ")}
                    </p>
                    <p className="text-xs text-ivoire/60">
                      {HANDLE_LABELS[c.options.anses] ?? c.options.anses}
                      {c.options.details.length > 0 ? ` · ${c.options.details.map((d) => DETAIL_LABELS[d] ?? d).join(", ")}` : ""}
                    </p>
                  </div>
                </div>
                <p className="text-sm text-ivoire/70">{st.help}</p>
                {c.reviewNote && (
                  <blockquote className="rounded-2xl border-l-2 border-lilas bg-lilas/10 px-4 py-3 text-sm text-ivoire/85">
                    <span className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.16em] text-lilas">Workshop note</span>
                    {c.reviewNote}
                  </blockquote>
                )}
                {st.phase === "saved" && <SavedCreationActions id={c.id} name={name} price={Math.max(c.price, MIN_CUSTOM_PRICE)} imageUrl={c.previewUrl} />}
                {st.orderId && (
                  <a href={`/commande/${st.orderId}`} className="self-start rounded-full border border-ivoire/20 px-4 py-2 text-xs font-semibold hover:bg-ivoire/10">
                    View order →
                  </a>
                )}
                <div className="mt-auto flex items-center justify-between border-t border-ivoire/10 pt-3 text-xs text-ivoire/55">
                  <span>Created on {formatDate(c.createdAt)}</span>
                  <PriceTag cents={st.orderId ? c.price : Math.max(c.price, MIN_CUSTOM_PRICE)} className="text-sm" />
                </div>
              </Panel>
            );
          })}
        </ul>
      )}
    </div>
  );
}

import type { Metadata } from "next";
import { listBagModels } from "@lf/db/catalog";
import { getCurrentUser } from "../../lib/auth";
import { CustomizeWizard } from "../../components/customize/CustomizeWizard";

// Catalogue lu à chaque requête.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Customize my bag",
  description:
    "Turn a garment you love into a one-of-a-kind bag: photo, fabric analysis, handles, finishes and an instant preview.",
};

/**
 * Every bag Lucky Factory makes now shares the same signature shape, so the
 * wizard no longer asks the customer to pick one — it always builds from
 * this single model (falling back to whichever one exists, if the catalog
 * is ever missing "lucky-hobo").
 */
const SHARED_MODEL_SLUG = "lucky-hobo";

export default async function PersonnaliserPage() {
  // Ouvert à tous : un visiteur peut générer un aperçu gratuit ; la connexion
  // n'est demandée qu'au moment d'ajouter le sac au panier.
  const user = await getCurrentUser();
  const models = await listBagModels();
  const model = models.find((m) => m.slug === SHARED_MODEL_SLUG) ?? models[0] ?? null;
  return (
    <main className="relative min-h-screen px-4 py-12 sm:px-8 sm:py-20">
      <div className="relative">
        <header className="mx-auto mb-12 max-w-3xl text-center">
          <p className="text-xs uppercase tracking-[0.2em] text-lilas-deep">Made to order · Upcycled</p>
          <h1 className="mt-4 font-display text-4xl text-ivoire sm:text-5xl">Create your bag</h1>
          <p className="mt-4 text-base text-ivoire/70">
            Give a second life to a garment that feels like you. Send us a photo, our AI analyzes the fabric,
            then pick your finishes and see an instant preview before you order.
          </p>
        </header>
        <CustomizeWizard model={model} signedIn={Boolean(user)} />
      </div>
    </main>
  );
}

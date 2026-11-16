import type { Metadata } from "next";
import { listBagModels } from "@lf/db/catalog";
import { CustomizeWizard } from "../../components/customize/CustomizeWizard";

// Catalogue lu à chaque requête.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Personnaliser mon sac",
  description:
    "Transformez un vêtement que vous aimez en sac unique : photo, analyse du tissu, choix du modèle et aperçu instantané.",
};

export default async function PersonnaliserPage() {
  const models = await listBagModels();
  return (
    <main className="min-h-screen px-4 py-12 sm:px-8 sm:py-20">
      <header className="mx-auto mb-12 max-w-3xl text-center">
        <p className="text-xs uppercase tracking-[0.2em] text-lilas-deep">Sur mesure · Upcyclé</p>
        <h1 className="mt-4 font-display text-4xl text-denim sm:text-5xl">Personnalisez votre sac</h1>
        <p className="mt-4 text-base text-denim/70">
          Offrez une seconde vie à un vêtement qui vous ressemble. Envoyez-nous une photo, notre IA analyse le
          tissu, puis composez votre modèle et découvrez son aperçu avant de le commander.
        </p>
      </header>
      <CustomizeWizard models={models} />
    </main>
  );
}

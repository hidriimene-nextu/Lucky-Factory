import type { Metadata } from "next";
import { listBagModels } from "@lf/db/catalog";
import { CustomizeWizard } from "../../components/customize/CustomizeWizard";

// Catalogue lu à chaque requête.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Customize my bag",
  description:
    "Turn a garment you love into a one-of-a-kind bag: photo, fabric analysis, model choice and an instant preview.",
};

export default async function PersonnaliserPage() {
  const models = await listBagModels();
  return (
    <main className="theme-dark relative -mt-[76px] min-h-screen px-4 pb-12 pt-[calc(76px+3rem)] sm:px-8 sm:pb-20 sm:pt-[calc(76px+5rem)]">
      <div className="ambient-glow" aria-hidden="true">
        <span />
        <span />
      </div>
      <div className="relative">
        <header className="mx-auto mb-12 max-w-3xl text-center">
          <p className="text-xs uppercase tracking-[0.2em] text-lilas-deep">Made to order · Upcycled</p>
          <h1 className="mt-4 font-display text-4xl text-ivoire sm:text-5xl">Create your bag</h1>
          <p className="mt-4 text-base text-ivoire/70">
            Give a second life to a garment that feels like you. Send us a photo, our AI analyzes the fabric,
            then build your model and see an instant preview before you order.
          </p>
        </header>
        <CustomizeWizard models={models} />
      </div>
    </main>
  );
}

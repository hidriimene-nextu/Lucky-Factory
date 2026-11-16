import type { Metadata } from "next";
import { Button } from "@lf/ui/components/Button";
import { Reveal } from "@lf/ui/motion/Reveal";
import { getImage } from "../../lib/images";

export const metadata: Metadata = {
  title: "Nos engagements",
  description:
    "Upcycling, fabrication à Bordeaux, partenariats avec la Croix-Rouge et Emmaüs : les engagements concrets de Lucky Factory face aux 700 000 tonnes de textiles jetées chaque année en France.",
};

const PILLARS = [
  {
    index: "01",
    title: "Upcycler plutôt que produire",
    text: "Nous ne tissons aucun mètre de tissu neuf pour nos sacs. Chaque pièce naît d'un vêtement existant — le vôtre, ou un textile de seconde main sélectionné par notre atelier. Les chutes sont réutilisées en doublures, pattes et petits accessoires.",
  },
  {
    index: "02",
    title: "Fabriqué en France, à Bordeaux",
    text: "Découpe, assemblage, finitions : tout est réalisé à la main dans notre atelier bordelais. Des circuits courts, des fournisseurs de fournitures choisis en France et en Europe, et un savoir-faire que nous voulons faire grandir localement.",
  },
  {
    index: "03",
    title: "Des partenaires solidaires",
    text: "Une partie de nos textiles provient de structures de l'économie sociale et solidaire, dont la Croix-Rouge française et Emmaüs. Nous récupérons les pièces qui ne trouvent pas preneur en boutique solidaire, et contribuons ainsi au financement de leurs actions.",
  },
  {
    index: "04",
    title: "Durabilité avant tout",
    text: "Coutures renforcées, fournitures métalliques, doublures résistantes : nos sacs sont pensés pour durer des années. Et si l'un d'eux s'abîme, notre atelier propose un service de réparation.",
  },
] as const;

const TRANSPARENCY = [
  { label: "Origine du tissu", value: "Indiquée sur chaque fiche produit : vêtement client, Croix-Rouge, Emmaüs ou friperie partenaire." },
  { label: "Lieu de fabrication", value: "Atelier Lucky Factory, Bordeaux (Gironde)." },
  { label: "Aperçu IA", value: "Toujours indicatif : un artisan valide chaque projet avant toute découpe." },
  { label: "Prix", value: "Matière, temps de main-d'œuvre et finitions détaillés sur demande." },
] as const;

/** Page « Nos engagements » : impact textile, fabrication française, partenaires, transparence. */
export default function EngagementsPage() {
  const visual = getImage("lifestyle-3");

  return (
    <article className="text-denim">
      <header className="mx-auto max-w-7xl px-5 pb-12 pt-16 md:pt-24">
        <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-denim/60">Mode circulaire</p>
        <h1 className="mt-4 font-display text-5xl leading-[1.02] tracking-tight md:text-7xl">Nos engagements</h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-denim/80">
          La mode a déjà assez produit. Chez Lucky Factory, nous partons de ce qui existe pour créer des sacs
          premium, et nous rendons compte de chacun de nos choix.
        </p>
      </header>

      {/* Chiffre clé */}
      <section aria-labelledby="impact-title" className="mx-auto max-w-7xl px-5">
        <div className="grid items-center gap-10 overflow-hidden rounded-[2.5rem] bg-denim px-6 py-14 text-ivoire md:grid-cols-2 md:px-14 md:py-20">
          <div className="flex flex-col gap-4">
            <h2 id="impact-title" className="text-[11px] font-semibold uppercase tracking-[0.3em] text-lilas">
              Le constat
            </h2>
            <p className="bg-holo bg-clip-text font-display text-6xl text-transparent md:text-7xl">700 000 tonnes</p>
            <p className="text-lg">de textiles sont jetées chaque année en France.</p>
            <p className="text-sm leading-relaxed text-ivoire/70">
              Une grande partie de ces vêtements est encore en bon état. Nous voulons prouver qu&apos;ils peuvent
              devenir des objets désirables, plutôt que finir enfouis ou incinérés.
            </p>
          </div>
          <img src={visual.src} alt={visual.alt} loading="lazy" className="aspect-[4/3] w-full rounded-[2rem] object-cover" />
        </div>
      </section>

      {/* Piliers */}
      <section aria-labelledby="piliers-title" className="mx-auto max-w-7xl px-5 py-20 md:py-28">
        <h2 id="piliers-title" className="mb-12 max-w-2xl font-display text-3xl tracking-tight md:text-4xl">
          Quatre engagements, tenus au quotidien
        </h2>
        <ul className="grid gap-x-12 gap-y-14 md:grid-cols-2">
          {PILLARS.map((p, i) => (
            <Reveal as="li" key={p.index} delay={(i % 2) * 0.1} className="flex flex-col gap-3 border-t border-denim/15 pt-6">
              <span className="font-display text-sm text-lilas-deep">{p.index}</span>
              <h3 className="font-display text-2xl tracking-tight">{p.title}</h3>
              <p className="leading-relaxed text-denim/80">{p.text}</p>
            </Reveal>
          ))}
        </ul>
      </section>

      {/* Transparence */}
      <section aria-labelledby="transparence-title" className="mx-auto max-w-5xl px-5 pb-20">
        <div className="rounded-[2rem] bg-poudre/40 px-6 py-12 md:px-12">
          <h2 id="transparence-title" className="font-display text-3xl tracking-tight">Transparence</h2>
          <p className="mt-3 max-w-2xl leading-relaxed text-denim/80">
            Ce que nous affichons, nous pouvons le prouver. Voici ce que vous trouverez pour chaque sac.
          </p>
          <dl className="mt-8 divide-y divide-denim/10">
            {TRANSPARENCY.map((t) => (
              <div key={t.label} className="grid gap-2 py-4 md:grid-cols-3">
                <dt className="font-medium">{t.label}</dt>
                <dd className="text-denim/80 md:col-span-2">{t.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-5 pb-24 text-center">
        <h2 className="font-display text-3xl tracking-tight md:text-4xl">Des sacs qui ont déjà une histoire</h2>
        <p className="mx-auto mt-4 max-w-xl leading-relaxed text-denim/80">
          Découvrez la collection : chaque modèle est une pièce unique, née d&apos;un vêtement auquel nous avons
          offert une seconde vie.
        </p>
        <Button href="/boutique" size="lg" className="mt-8">
          Découvrir la boutique
        </Button>
      </section>
    </article>
  );
}

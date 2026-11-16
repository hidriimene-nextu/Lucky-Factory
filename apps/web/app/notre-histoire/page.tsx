import type { Metadata } from "next";
import { Button } from "@lf/ui/components/Button";
import { Badge } from "@lf/ui/components/Badge";
import { Reveal } from "@lf/ui/motion/Reveal";
import { getImage } from "../../lib/images";

export const metadata: Metadata = {
  title: "Notre histoire",
  description:
    "Lucky Factory est née à Bordeaux d'une idée simple : transformer les vêtements oubliés et chargés de souvenirs en sacs premium, uniques et fabriqués en France.",
};

const CHAPTERS = [
  {
    year: "Le déclic",
    title: "Une armoire pleine de souvenirs",
    text: "Tout commence devant une armoire. Une veste en jean qu'on ne porte plus, un blazer hérité d'une grand-mère, une chemise trop petite mais impossible à jeter. Ces vêtements oubliés ont une valeur sentimentale que le marché de la seconde main ne sait pas reconnaître.",
  },
  {
    year: "L'idée",
    title: "Des vêtements aux sacs",
    text: "Plutôt que de les laisser dormir, pourquoi ne pas leur donner une nouvelle forme ? Un sac se porte tous les jours, il accompagne, il se transmet. Le tissu d'un souvenir devient un objet du quotidien, premium et durable.",
  },
  {
    year: "L'atelier",
    title: "Bordeaux, point d'ancrage",
    text: "Lucky Factory s'installe à Bordeaux. Chaque sac y est conçu, découpé et cousu à la main, en petites séries ou en pièce unique, avec l'exigence d'une maison de maroquinerie et la liberté d'une jeune marque.",
  },
] as const;

const FOUNDERS = [
  {
    name: "Camille Daguin",
    role: "Co-fondatrice — création & atelier",
    text: "Elle imagine les modèles, choisit les finitions et veille à ce que chaque coupe respecte l'histoire du tissu.",
  },
  {
    name: "Joséphine Saint Ygnan",
    role: "Co-fondatrice — marque & expérience client",
    text: "Elle construit l'univers Lucky Factory et accompagne chaque client, de la photo du vêtement à la réception du sac.",
  },
] as const;

/** Page « Notre histoire » : genèse de la marque, fondatrices, atelier bordelais. */
export default function NotreHistoirePage() {
  const hero = getImage("lifestyle-1");
  const atelier = getImage("lifestyle-2");

  return (
    <article className="text-denim">
      {/* Ouverture */}
      <header className="mx-auto grid max-w-7xl gap-12 px-5 pb-16 pt-16 md:grid-cols-12 md:pt-24">
        <div className="flex flex-col gap-6 md:col-span-7">
          <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-denim/60">Lucky Factory · Bordeaux</p>
          <h1 className="font-display text-5xl leading-[1.02] tracking-tight md:text-7xl">Notre histoire</h1>
          <p className="max-w-xl text-lg leading-relaxed text-denim/80">
            Nous croyons que les vêtements qui nous ont accompagnés méritent mieux qu&apos;un fond de placard.
            Lucky Factory les transforme en sacs premium, uniques et fabriqués en France — pour que vos souvenirs
            continuent de vous suivre.
          </p>
        </div>
        <Reveal className="md:col-span-5">
          <img
            src={hero.src}
            alt={hero.alt}
            className="aspect-[4/5] w-full rounded-[2rem] object-cover shadow-card"
          />
        </Reveal>
      </header>

      {/* Chapitres */}
      <section aria-labelledby="genese-title" className="mx-auto max-w-5xl px-5 py-16 md:py-24">
        <h2 id="genese-title" className="mb-12 font-display text-3xl tracking-tight md:text-4xl">
          De l&apos;armoire à l&apos;atelier
        </h2>
        <ol className="flex flex-col gap-12">
          {CHAPTERS.map((c, i) => (
            <Reveal as="li" key={c.title} delay={i * 0.08} className="grid gap-4 border-t border-denim/15 pt-8 md:grid-cols-12">
              <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-lilas-deep md:col-span-3">{c.year}</p>
              <div className="flex flex-col gap-3 md:col-span-9">
                <h3 className="font-display text-2xl tracking-tight">{c.title}</h3>
                <p className="leading-relaxed text-denim/80">{c.text}</p>
              </div>
            </Reveal>
          ))}
        </ol>
      </section>

      {/* Citation */}
      <section className="mx-auto max-w-7xl px-5">
        <div className="rounded-[2.5rem] bg-denim px-6 py-16 text-ivoire md:px-16 md:py-24">
          <blockquote className="mx-auto max-w-3xl text-center">
            <p className="font-display text-3xl leading-snug tracking-tight md:text-5xl">
              « Un vêtement oublié n&apos;est pas un déchet. C&apos;est une histoire qui attend sa suite. »
            </p>
            <footer className="mt-6 text-sm uppercase tracking-[0.25em] text-lilas">Camille &amp; Joséphine</footer>
          </blockquote>
        </div>
      </section>

      {/* Fondatrices */}
      <section aria-labelledby="fondatrices-title" className="mx-auto grid max-w-7xl gap-12 px-5 py-20 md:grid-cols-12 md:py-28">
        <Reveal className="md:col-span-5">
          <img
            src={atelier.src}
            alt={atelier.alt}
            loading="lazy"
            className="aspect-square w-full rounded-[2rem] object-cover"
          />
        </Reveal>
        <div className="flex flex-col gap-8 md:col-span-7">
          <Badge kind="upcycle" className="self-start">Fondatrices</Badge>
          <h2 id="fondatrices-title" className="font-display text-3xl tracking-tight md:text-4xl">
            Deux Bordelaises, une même conviction
          </h2>
          <ul className="flex flex-col gap-8">
            {FOUNDERS.map((f) => (
              <li key={f.name} className="flex flex-col gap-1 border-l-2 border-lilas pl-5">
                <p className="font-display text-xl">{f.name}</p>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-denim/60">{f.role}</p>
                <p className="mt-2 leading-relaxed text-denim/80">{f.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Appel à l'action */}
      <section className="mx-auto max-w-3xl px-5 pb-24 text-center">
        <h2 className="font-display text-3xl tracking-tight md:text-4xl">Et votre histoire ?</h2>
        <p className="mx-auto mt-4 max-w-xl leading-relaxed text-denim/80">
          Envoyez-nous la photo d&apos;un vêtement qui compte pour vous : notre IA analyse le tissu, vous
          visualisez votre futur sac, et notre atelier valide chaque projet avant fabrication.
        </p>
        <Button href="/personnaliser" variant="outline" size="lg" className="mt-8">
          Personnaliser mon sac
        </Button>
      </section>
    </article>
  );
}

import { Button } from "@lf/ui/components/Button";
import { Reveal } from "@lf/ui/motion/Reveal";

const ITEMS = [
  {
    figure: "700 000 tonnes",
    title: "de textiles jetés chaque année en France",
    text: "Nous leur offrons une seconde vie plutôt qu'une décharge.",
  },
  {
    figure: "Made in France",
    title: "Cousu à la main à Bordeaux",
    text: "Un atelier local, des circuits courts et un savoir-faire artisanal.",
  },
  {
    figure: "100 % unique",
    title: "Des pièces uniques",
    text: "Chaque sac naît d'un vêtement différent : aucun n'a de jumeau.",
  },
] as const;

/** Bloc engagements : impact textile, fabrication française, pièces uniques. */
export function Commitments() {
  return (
    <section aria-labelledby="engagements-title" className="mx-auto max-w-7xl px-5 py-20 md:py-28">
      <div className="overflow-hidden rounded-[2.5rem] bg-denim px-6 py-14 text-ivoire md:px-14 md:py-20">
        <div className="mb-12 flex flex-col gap-3 md:max-w-2xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-lilas">Nos engagements</p>
          <h2 id="engagements-title" className="font-display text-4xl tracking-tight md:text-5xl">
            La mode a déjà assez produit.
          </h2>
        </div>
        <ul className="grid gap-10 md:grid-cols-3">
          {ITEMS.map((item, i) => (
            <Reveal as="li" key={item.figure} delay={i * 0.1} className="flex flex-col gap-2 border-t border-ivoire/20 pt-6">
              <p className="bg-holo bg-clip-text font-display text-4xl text-transparent md:text-5xl">{item.figure}</p>
              <p className="font-medium">{item.title}</p>
              <p className="text-sm text-ivoire/70">{item.text}</p>
            </Reveal>
          ))}
        </ul>
        <Button href="/engagements" variant="outline" className="mt-12 border-ivoire text-ivoire hover:bg-ivoire/10">
          Découvrir nos engagements
        </Button>
      </div>
    </section>
  );
}

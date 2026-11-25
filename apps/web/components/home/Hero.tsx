import { Button } from "@lf/ui/components/Button";
import { getImage } from "../../lib/images";
import { HeroStage } from "./HeroStage";

/**
 * Home hero — "dark chrome Y2K" composition : colonne de texte à gauche
 * (titre/sous-titre/CTA, puis une ligne de preuve sociale) et, à droite,
 * la scène 3D (HeroStage) qui reproduit fidèlement le positionnement et le
 * mouvement des calques de la maquette de référence (docs/Lucky_Factory.html) :
 * trois photos en parallaxe à profondeur variable + quatre breloques
 * chromées flottantes (deux d'entre elles tournant en continu), le tout
 * inclinable au pointeur. Les CTA n'ont plus d'effet "magnétique" qui suit
 * le curseur (jugé trop prononcé) : ils se contentent d'un léger
 * soulèvement au survol, comme dans la maquette (transform:translateY(-2px)).
 */

const PROOF_ITEMS = [
  { value: "100%", label: "upcycled textiles" },
  { value: "FR", label: "made in Bordeaux" },
  { value: "1-of-1", label: "unique pieces" },
] as const;

export function Hero() {
  const hero = getImage("hero");
  const sideA = getImage("lifestyle-1");
  const sideB = getImage("lifestyle-4");

  return (
    // -mt/pt : le fond sombre remonte derrière le header (sticky, transparent
    // en dehors de sa pastille) pour qu'il n'y ait plus de bande claire
    // visible tout en haut de la page entre le header et le Hero.
    <div className="theme-dark relative -mt-[76px] overflow-hidden pt-[76px]">
      <div className="ambient-glow" aria-hidden="true">
        <span />
        <span />
      </div>
      <section
        aria-labelledby="hero-title"
        className="relative mx-auto max-w-7xl px-5 pb-16 pt-8 md:pb-24 md:pt-14"
      >
        <div className="grid gap-12 md:grid-cols-[1.05fr_0.95fr] md:items-center md:gap-16">
        <div className="relative z-10 flex flex-col gap-6">
          <h1
            id="hero-title"
            data-testid="hero-headline"
            className="font-display text-4xl font-bold italic leading-[1.05] text-white md:text-6xl"
          >
            Turn your clothes into unique bags.
          </h1>
          <span
            data-testid="hero-headline-accent"
            aria-hidden="true"
            className="block h-1.5 w-28 rounded-full bg-lilas md:w-36"
          />
          <p
            data-testid="hero-subtitle"
            className="max-w-sm text-base leading-relaxed text-ivoire/80 md:text-lg"
          >
            Premium, sustainable and personalized upcycled handbags.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button
              href="/boutique"
              size="lg"
              withIcon={false}
              className="!bg-ivoire !text-denim hover:!bg-white"
            >
              Shop the collection <span aria-hidden="true">→</span>
            </Button>
            <Button
              href="/personnaliser"
              size="lg"
              withIcon={false}
              className="!bg-lilas !text-denim hover:!bg-lilas-deep"
            >
              Create your bag <span aria-hidden="true">+</span>
            </Button>
          </div>

          <ul
            data-testid="hero-proof"
            className="mt-4 flex flex-wrap gap-x-8 gap-y-4 border-t border-ivoire/10 pt-6"
          >
            {PROOF_ITEMS.map((item) => (
              <li key={item.label} data-testid="hero-proof-item" className="flex flex-col">
                <span className="text-chrome font-display text-2xl font-bold">{item.value}</span>
                <span className="text-xs uppercase tracking-wide text-ivoire/60">{item.label}</span>
              </li>
            ))}
          </ul>
        </div>

        <HeroStage hero={hero} sideA={sideA} sideB={sideB} />
        </div>
      </section>
    </div>
  );
}

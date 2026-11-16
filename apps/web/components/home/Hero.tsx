import { Button } from "@lf/ui/components/Button";
import { HolographicBackground } from "@lf/ui/motion/HolographicBackground";
import { MagneticButton } from "@lf/ui/motion/MagneticButton";
import { getImage } from "../../lib/images";
import { HeroObjects } from "./HeroObjects";

/** Hero d'accueil : fond holographique, accroche, CTA et visuel principal. */
export function Hero() {
  const hero = getImage("hero");
  return (
    <HolographicBackground className="overflow-hidden">
      <section
        aria-labelledby="hero-title"
        className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 pb-20 pt-14 md:grid-cols-[1.1fr_0.9fr] md:gap-16 md:pb-28 md:pt-24"
      >
        {/* Objets chromés flottants, purement décoratifs */}
        <HeroObjects className="pointer-events-none absolute inset-0 -z-0 opacity-90" />

        <div className="relative z-10 flex flex-col gap-7">
          <p className="inline-flex w-fit items-center gap-2 rounded-full border border-ivoire/70 bg-ivoire/60 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.28em] text-lilas-deep backdrop-blur">
            <span aria-hidden="true">✦</span> Upcyclé à Bordeaux
          </p>
          <h1
            id="hero-title"
            className="font-display text-[2.6rem] leading-[1.02] tracking-tight text-denim sm:text-6xl lg:text-7xl"
          >
            Des sacs uniques nés d&apos;une <span className="text-chrome">seconde vie</span>.
          </h1>
          <p className="max-w-xl text-base leading-relaxed text-denim/80 md:text-lg">
            Nous transformons vos vêtements oubliés en sacs premium, chacun pièce unique,
            imaginés et cousus à la main à Bordeaux.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
            <MagneticButton>
              <Button href="/boutique" size="lg">
                Découvrir la collection
              </Button>
            </MagneticButton>
            <MagneticButton>
              <Button href="/personnaliser" variant="outline" size="lg">
                Personnaliser mon sac
              </Button>
            </MagneticButton>
          </div>
        </div>

        <div className="relative z-10 mx-auto w-full max-w-md md:max-w-none">
          <div className="surface-chrome rounded-[2.5rem] p-2">
            <img
              src={hero.src}
              alt={hero.alt}
              width={900}
              height={1100}
              fetchPriority="high"
              className="aspect-[4/5] w-full rounded-[2.1rem] object-cover"
            />
          </div>
          <span
            aria-hidden="true"
            className="surface-chrome absolute -bottom-5 -left-3 rounded-full px-5 py-2 text-xs font-semibold uppercase tracking-[0.25em] text-denim md:-left-8"
          >
            Pièce unique ✦
          </span>
        </div>
      </section>
    </HolographicBackground>
  );
}

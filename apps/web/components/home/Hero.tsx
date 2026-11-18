import { Button } from "@lf/ui/components/Button";
import { MagneticButton } from "@lf/ui/motion/MagneticButton";
import { getImage } from "../../lib/images";
import { HeroObjects } from "./HeroObjects";

/**
 * Home hero (screen 01 of the mockup): large rounded photo card with a
 * bold italic white headline, a lilac accent rule, a subtitle, and two
 * CTAs ("Shop the collection" / "Create your bag").
 */
export function Hero() {
  const hero = getImage("hero");
  return (
    <section
      aria-labelledby="hero-title"
      className="relative mx-auto max-w-7xl px-5 pb-10 pt-8 md:pb-16 md:pt-12"
    >
      <div
        data-testid="hero-card"
        className="relative isolate overflow-hidden rounded-[2rem] bg-denim shadow-card md:rounded-[2.75rem]"
      >
        <img
          src={hero.src}
          alt={hero.alt}
          width={1600}
          height={1000}
          fetchPriority="high"
          className="h-[34rem] w-full object-cover md:h-[38rem]"
        />

        <div
          data-testid="hero-star"
          className="pointer-events-none absolute right-6 top-6 h-20 w-20 opacity-90 md:right-12 md:top-10 md:h-28 md:w-28"
        >
          <HeroObjects className="h-full w-full" />
        </div>

        <div className="absolute inset-0 flex flex-col justify-center gap-6 p-8 md:w-3/5 md:p-14">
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
            className="max-w-sm text-base leading-relaxed text-white/90 md:text-lg"
          >
            Premium, sustainable and personalized upcycled handbags.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <MagneticButton>
              <Button
                href="/boutique"
                size="lg"
                withIcon={false}
                className="!bg-ivoire !text-denim hover:!bg-white"
              >
                Shop the collection <span aria-hidden="true">→</span>
              </Button>
            </MagneticButton>
            <MagneticButton>
              <Button
                href="/personnaliser"
                size="lg"
                withIcon={false}
                className="!bg-lilas !text-denim hover:!bg-lilas-deep"
              >
                Create your bag <span aria-hidden="true">+</span>
              </Button>
            </MagneticButton>
          </div>
        </div>
      </div>
    </section>
  );
}

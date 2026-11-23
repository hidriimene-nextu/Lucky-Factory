import { Button } from "@lf/ui/components/Button";
import { MagneticButton } from "@lf/ui/motion/MagneticButton";
import { getImage } from "../../lib/images";
import { HeroObjects } from "./HeroObjects";

/**
 * Home hero — "dark chrome Y2K" composition (step 1/N of the visual
 * refresh): text column on the left (unchanged headline/subtitle/CTAs, plus
 * a new social proof row) and, on the right, the main hero photo layered
 * with two overlapping lifestyle photos and the floating chrome charms
 * (HeroObjects), echoing the reference mockup's stacked photo cards without
 * a new color palette (same denim/lilas/ivoire tokens, glass surfaces).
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
    <div className="theme-dark relative overflow-hidden">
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

        <div className="relative mx-auto aspect-[4/5] w-full max-w-sm md:max-w-none md:aspect-[5/6]">
          <div
            data-testid="hero-card"
            className="glass absolute inset-0 z-0 overflow-hidden rounded-[2rem] shadow-card md:rounded-[2.75rem]"
          >
            <img
              src={hero.src}
              alt={hero.alt}
              width={1200}
              height={1500}
              fetchPriority="high"
              className="h-full w-full object-cover"
            />
          </div>

          <div
            data-testid="hero-lifestyle-1"
            className="glass absolute -left-6 bottom-10 z-20 w-32 -rotate-6 overflow-hidden rounded-2xl shadow-card md:-left-14 md:bottom-14 md:w-44"
          >
            <img
              src={sideA.src}
              alt={sideA.alt}
              width={400}
              height={500}
              className="h-40 w-full object-cover md:h-56"
            />
          </div>

          <div
            data-testid="hero-lifestyle-2"
            className="glass absolute -right-4 top-8 z-20 w-28 rotate-6 overflow-hidden rounded-2xl shadow-card md:-right-10 md:top-10 md:w-40"
          >
            <img
              src={sideB.src}
              alt={sideB.alt}
              width={400}
              height={500}
              className="h-36 w-full object-cover md:h-48"
            />
          </div>

          <div
            data-testid="hero-star"
            className="pointer-events-none absolute -right-6 -top-10 z-30 h-20 w-20 opacity-90 md:-right-10 md:-top-14 md:h-28 md:w-28"
          >
            <HeroObjects className="h-full w-full" />
          </div>
        </div>
        </div>
      </section>
    </div>
  );
}

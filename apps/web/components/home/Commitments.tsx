import { Button } from "@lf/ui/components/Button";
import { Reveal } from "@lf/ui/motion/Reveal";

const ITEMS = [
  {
    figure: "17.03 million tons",
    title: "of US textiles entered municipal solid waste in 2018",
    text: "We give them a second life instead of a landfill.",
  },
  {
    figure: "Made in the USA",
    title: "Handcrafted in Boston",
    text: "A local workshop, short supply chains and genuine craftsmanship.",
  },
  {
    figure: "100% unique",
    title: "One-of-a-kind pieces",
    text: "Each bag is born from a different garment: no two are ever alike.",
  },
] as const;

/** Commitments block: textile impact, US craftsmanship, unique pieces. */
export function Commitments() {
  return (
    <section aria-labelledby="commitments-title" className="mx-auto max-w-7xl px-5 py-20 md:py-28">
      <div className="relative overflow-hidden rounded-[2.5rem] bg-denim px-6 py-14 text-ivoire md:px-14 md:py-20">
        {/* Breloques chromées décoratives (coin supérieur droit) */}
        <div aria-hidden="true" className="pointer-events-none absolute right-4 top-6 hidden sm:block md:right-12 md:top-10">
          {/* Léger flottement des breloques (désactivé si « réduire les animations »). */}
          <style>{`
            @keyframes lf-charm-float-a { from { transform: translateY(-4px) rotate(-15deg); } to { transform: translateY(5px) rotate(-9deg); } }
            @keyframes lf-charm-float-b { from { transform: translateY(4px) rotate(-5deg); } to { transform: translateY(-5px) rotate(6deg); } }
            .lf-charm-float-a { animation: lf-charm-float-a 4.8s ease-in-out infinite alternate; }
            .lf-charm-float-b { animation: lf-charm-float-b 3.9s ease-in-out -1.2s infinite alternate; }
            @media (prefers-reduced-motion: reduce) { .lf-charm-float-a, .lf-charm-float-b { animation: none; } }
          `}</style>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/charm-fleur.webp"
            alt=""
            className="lf-charm-float-a w-20 -rotate-12 md:w-28"
            style={{ filter: "drop-shadow(0 10px 14px rgba(0,0,0,.45))" }}
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/charm-etoile.webp"
            alt=""
            className="lf-charm-float-b absolute -left-16 top-14 w-16 md:-left-20 md:top-20 md:w-20"
            style={{ filter: "drop-shadow(0 8px 12px rgba(0,0,0,.45))" }}
          />
        </div>
        <div className="mb-12 flex flex-col gap-3 md:max-w-2xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-lilas">Our commitments</p>
          <h2 id="commitments-title" className="font-display text-4xl font-bold italic tracking-tight md:text-5xl">
            Sustainability is not an afterthought.
          </h2>
        </div>
        <ul className="grid gap-10 md:grid-cols-3">
          {ITEMS.map((item, i) => (
            <Reveal as="li" key={item.figure} delay={i * 0.1} className="flex flex-col gap-2 border-t border-ivoire/20 pt-6">
              <p className="bg-holo bg-clip-text pb-[0.12em] font-display text-4xl leading-[1.15] text-transparent md:text-5xl">{item.figure}</p>
              <p className="font-medium">{item.title}</p>
              <p className="text-sm text-ivoire/70">{item.text}</p>
            </Reveal>
          ))}
        </ul>
        <Button href="/engagements" variant="outline" className="mt-12 border-ivoire text-ivoire hover:bg-ivoire/10">
          Discover our commitments
        </Button>
      </div>
    </section>
  );
}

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
      <div className="overflow-hidden rounded-[2.5rem] bg-denim px-6 py-14 text-ivoire md:px-14 md:py-20">
        <div className="mb-12 flex flex-col gap-3 md:max-w-2xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-lilas">Our commitments</p>
          <h2 id="commitments-title" className="font-display text-4xl font-bold italic tracking-tight md:text-5xl">
            Sustainability is not an afterthought.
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
          Discover our commitments
        </Button>
      </div>
    </section>
  );
}

import type { Metadata } from "next";
import { Button } from "@lf/ui/components/Button";
import { Reveal } from "@lf/ui/motion/Reveal";

export const metadata: Metadata = {
  title: "Our commitments",
  description:
    "Upcycling, manufacturing in Boston, partnerships with local donation charities: Lucky Factory's concrete commitments in the face of the 17.03 million US short tons of textiles that entered municipal solid waste in 2018.",
};

/** Photo de la section "The facts" : une pile de vêtements, les tonnes de textile jetées. */
const TEXTILE_PILE = {
  src: "/photos/textile-pile.webp",
  alt: "A pile of discarded clothes: denim jackets, knitwear, satin and striped tops",
};

const PILLARS = [
  {
    index: "01",
    title: "Upcycle rather than produce",
    text: "We don't weave a single metre of new fabric for our bags. Every piece is born from an existing garment — yours, or a second-hand textile selected by our workshop. Offcuts are reused as linings, tabs and small accessories.",
  },
  {
    index: "02",
    title: "Made in the USA, in Boston",
    text: "Cutting, assembly, finishing: everything is done by hand in our Boston workshop. Short supply chains, suppliers chosen across the USA, and a craft we want to help grow locally.",
  },
  {
    index: "03",
    title: "Solidarity partners",
    text: "Some of our textiles come from donation and thrift organisations, including Goodwill and the Salvation Army. We take in pieces that don't find a buyer in their charity shops, helping fund their work.",
  },
  {
    index: "04",
    title: "Durability above all",
    text: "Reinforced seams, metal hardware, sturdy linings: our bags are designed to last for years. And if one gets damaged, our workshop offers a repair service.",
  },
] as const;

const TRANSPARENCY = [
  { label: "Fabric origin", value: "Shown on every product page: a customer's garment, Goodwill, the Salvation Army or a partner thrift shop." },
  { label: "Place of manufacture", value: "Lucky Factory workshop, Boston, Massachusetts." },
  { label: "AI preview", value: "Always indicative: a craftsperson approves every project before any cutting." },
  { label: "Price", value: "Material, labour time and finishes detailed on request." },
] as const;

/** "Our commitments" page: textile impact, US manufacturing, partners, transparency. */
export default function EngagementsPage() {
  return (
    <article className="text-ivoire">
      <header className="mx-auto max-w-7xl px-5 pb-12 pt-16 md:pt-24">
        <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-ivoire/60">Circular fashion</p>
        <h1 className="mt-4 font-display text-5xl leading-[1.02] tracking-tight md:text-7xl">Our commitments</h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-ivoire/80">
          Fashion has already produced enough. At Lucky Factory, we start from what already exists to create
          premium bags, and we're accountable for every choice we make.
        </p>
      </header>

      {/* Chiffre clé */}
      <section aria-labelledby="impact-title" className="mx-auto max-w-7xl px-5">
        <div className="grid items-center gap-12 rounded-[2.5rem] bg-denim px-6 py-14 text-ivoire md:grid-cols-2 md:px-14 md:py-20">
          <div className="flex flex-col gap-4">
            <h2 id="impact-title" className="text-[11px] font-semibold uppercase tracking-[0.3em] text-lilas">
              The facts
            </h2>
            <p className="bg-holo bg-clip-text pb-[0.12em] font-display text-6xl leading-[1.15] text-transparent md:text-7xl">17.03 million</p>
            <p className="text-lg">US short tons of textiles entered municipal solid waste in 2018.</p>
            <p className="text-sm leading-relaxed text-ivoire/70">
              A large share of these clothes are still in good condition. We want to prove they can become
              desirable objects, rather than ending up buried or incinerated.
            </p>
          </div>
          <figure className="relative mx-auto w-full max-w-md md:max-w-none">
            <img
              src={TEXTILE_PILE.src}
              alt={TEXTILE_PILE.alt}
              loading="lazy"
              width={462}
              height={462}
              className="aspect-square w-full rounded-[2rem] object-cover shadow-card"
            />
            {/* Breloques chromées décoratives autour de la photo */}
            <img
              src="/brand/charm-etoile.webp"
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute -left-6 -top-8 w-24 md:-left-10 md:w-32"
              style={{ filter: "drop-shadow(0 10px 14px rgba(0,0,0,.45))" }}
            />
            <img
              src="/brand/charm-coeur.webp"
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-6 -right-4 w-20 rotate-12 md:-right-8 md:w-28"
              style={{ filter: "drop-shadow(0 10px 14px rgba(0,0,0,.45))" }}
            />
            <img
              src="/brand/charm-fleur.webp"
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute -right-3 top-6 w-14 -rotate-12 md:-right-6 md:w-16"
              style={{ filter: "drop-shadow(0 8px 12px rgba(0,0,0,.45))" }}
            />
          </figure>
        </div>
      </section>

      {/* Piliers */}
      <section aria-labelledby="piliers-title" className="mx-auto max-w-7xl px-5 py-20 md:py-28">
        <h2 id="piliers-title" className="mb-12 max-w-2xl font-display text-3xl tracking-tight md:text-4xl">
          Four commitments, kept every day
        </h2>
        <ul className="grid gap-x-12 gap-y-14 md:grid-cols-2">
          {PILLARS.map((p, i) => (
            <Reveal as="li" key={p.index} delay={(i % 2) * 0.1} className="flex flex-col gap-3 border-t border-ivoire/15 pt-6">
              <span className="font-display text-sm text-lilas-deep">{p.index}</span>
              <h3 className="font-display text-2xl tracking-tight">{p.title}</h3>
              <p className="leading-relaxed text-ivoire/80">{p.text}</p>
            </Reveal>
          ))}
        </ul>
      </section>

      {/* Transparence */}
      <section aria-labelledby="transparence-title" className="mx-auto max-w-5xl px-5 pb-20">
        <div className="rounded-[2rem] bg-brume/50 px-6 py-12 md:px-12">
          <h2 id="transparence-title" className="font-display text-3xl tracking-tight">Transparency</h2>
          <p className="mt-3 max-w-2xl leading-relaxed text-ivoire/80">
            What we claim, we can prove. Here&apos;s what you&apos;ll find for every bag.
          </p>
          <dl className="mt-8 divide-y divide-ivoire/10">
            {TRANSPARENCY.map((t) => (
              <div key={t.label} className="grid gap-2 py-4 md:grid-cols-3">
                <dt className="font-medium">{t.label}</dt>
                <dd className="text-ivoire/80 md:col-span-2">{t.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-5 pb-24 text-center">
        <h2 className="font-display text-3xl tracking-tight md:text-4xl">Bags that already have a story</h2>
        <p className="mx-auto mt-4 max-w-xl leading-relaxed text-ivoire/80">
          Discover the collection: every piece is one of a kind, born from a garment we&apos;ve given a
          second life.
        </p>
        <Button href="/boutique" size="lg" className="mt-8">
          Discover the shop
        </Button>
      </section>
    </article>
  );
}

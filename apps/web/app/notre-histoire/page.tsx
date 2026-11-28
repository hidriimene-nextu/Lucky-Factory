import type { Metadata } from "next";
import { Button } from "@lf/ui/components/Button";
import { Badge } from "@lf/ui/components/Badge";
import { Reveal } from "@lf/ui/motion/Reveal";
import { getImage } from "../../lib/images";

export const metadata: Metadata = {
  title: "Our story",
  description:
    "Lucky Factory was born from a simple idea: turning forgotten, sentimental clothes into premium bags, each one unique and made in the USA, in Boston.",
};

const CHAPTERS = [
  {
    year: "The spark",
    title: "A wardrobe full of memories",
    text: "It all starts in front of a wardrobe. A denim jacket you no longer wear, a blazer inherited from your grandmother, a shirt that's too small but impossible to throw away. These forgotten clothes carry a sentimental value the second-hand market doesn't know how to recognise.",
  },
  {
    year: "The idea",
    title: "From clothes to bags",
    text: "Rather than let them sleep in a drawer, why not give them a new shape? A bag is carried every day — it accompanies you, it gets passed on. The fabric of a memory becomes an everyday object, premium and built to last.",
  },
  {
    year: "The workshop",
    title: "Boston, our anchor",
    text: "Lucky Factory sets up in Boston. Every bag is designed, cut and hand-sewn there, in small batches or as a one-of-a-kind piece, with the rigour of a leather goods house and the freedom of a young brand.",
  },
] as const;

const FOUNDERS = [
  {
    name: "Camille Daguin",
    role: "Co-founder — design & workshop",
    text: "She imagines the designs, chooses the finishes and makes sure every cut respects the story of the fabric.",
  },
  {
    name: "Joséphine Saint Ygnan",
    role: "Co-founder — brand & customer experience",
    text: "She builds the Lucky Factory universe and guides every customer, from the garment photo to the bag's arrival.",
  },
  {
    name: "Imene Hidri",
    role: "Co-founder — full-stack engineering",
    text: "From Lyon, and trained at the same school, she builds and runs the Lucky Factory website end to end, from the AI preview to checkout.",
  },
] as const;

/** "Our story" page: brand genesis, founders, Boston workshop. */
export default function NotreHistoirePage() {
  const hero = getImage("lifestyle-1");
  const atelier = getImage("team");

  return (
    <article className="text-ivoire">
      {/* Ouverture */}
      <header className="mx-auto grid max-w-7xl gap-12 px-5 pb-16 pt-16 md:grid-cols-12 md:pt-24">
        <div className="flex flex-col gap-6 md:col-span-7">
          <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-ivoire/60">Lucky Factory · Boston</p>
          <h1 className="font-display text-5xl leading-[1.02] tracking-tight md:text-7xl">Our story</h1>
          <p className="max-w-xl text-lg leading-relaxed text-ivoire/80">
            We believe the clothes that have been with us deserve better than the back of a wardrobe.
            Lucky Factory turns them into premium bags, each one unique and made in the USA — so your memories
            can keep following you.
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
          From the wardrobe to the workshop
        </h2>
        <ol className="flex flex-col gap-12">
          {CHAPTERS.map((c, i) => (
            <Reveal as="li" key={c.title} delay={i * 0.08} className="grid gap-4 border-t border-ivoire/15 pt-8 md:grid-cols-12">
              <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-lilas-deep md:col-span-3">{c.year}</p>
              <div className="flex flex-col gap-3 md:col-span-9">
                <h3 className="font-display text-2xl tracking-tight">{c.title}</h3>
                <p className="leading-relaxed text-ivoire/80">{c.text}</p>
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
              &ldquo;A forgotten garment isn&apos;t waste. It&apos;s a story waiting for its next chapter.&rdquo;
            </p>
            <footer className="mt-6 text-sm uppercase tracking-[0.25em] text-lilas">Camille, Joséphine &amp; Imene</footer>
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
          <Badge kind="upcycle" className="self-start">Founders</Badge>
          <h2 id="fondatrices-title" className="font-display text-3xl tracking-tight md:text-4xl">
            Three students, one shared conviction
          </h2>
          <ul className="flex flex-col gap-8">
            {FOUNDERS.map((f) => (
              <li key={f.name} className="flex flex-col gap-1 border-l-2 border-lilas pl-5">
                <p className="font-display text-xl">{f.name}</p>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ivoire/60">{f.role}</p>
                <p className="mt-2 leading-relaxed text-ivoire/80">{f.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Appel à l'action */}
      <section className="mx-auto max-w-3xl px-5 pb-24 text-center">
        <h2 className="font-display text-3xl tracking-tight md:text-4xl">What&apos;s your story?</h2>
        <p className="mx-auto mt-4 max-w-xl leading-relaxed text-ivoire/80">
          Send us the photo of a garment that matters to you: our AI analyses the fabric, you preview
          your future bag, and our workshop approves every project before it's made.
        </p>
        <Button
          href="/personnaliser"
          variant="outline"
          size="lg"
          className="mt-8 !border-ivoire/30 !bg-transparent !text-ivoire hover:!bg-ivoire/10"
        >
          Customize my bag
        </Button>
      </section>
    </article>
  );
}

import { Reveal } from "@lf/ui/motion/Reveal";
import { getImage } from "../../lib/images";

const STEPS = [
  {
    key: "step-1",
    title: "Upload your garment",
    text: "Snap a photo of the clothing piece that has been sitting in your wardrobe.",
  },
  {
    key: "step-2",
    title: "Customize with AI",
    text: "Our AI identifies the fabric and suggests the bag shapes and finishes it can become.",
  },
  {
    key: "step-3",
    title: "Receive your unique bag",
    text: "Your one-of-a-kind bag is handcrafted in Bordeaux and shipped straight to your door.",
  },
] as const;

/** "How it works" section: the customization journey in three steps. */
export function HowItWorks() {
  return (
    <section aria-labelledby="how-it-works-title" className="bg-brume/40 py-20 md:py-28">
      <div className="mx-auto max-w-7xl px-5">
        <div className="mb-12 flex max-w-2xl flex-col gap-3 md:mb-16">
          <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-lilas-deep">Customization</p>
          <h2 id="how-it-works-title" className="font-display text-4xl tracking-tight text-ivoire md:text-5xl">
            How it works
          </h2>
          <p className="text-ivoire/70">From a forgotten garment to your signature bag, in three steps.</p>
        </div>
        <ol className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {STEPS.map((step, i) => {
            const img = getImage(step.key);
            return (
              <Reveal as="li" key={step.key} delay={i * 0.1} className="flex flex-col gap-4">
                <div className="relative overflow-hidden rounded-3xl border border-ivoire bg-ivoire shadow-soft">
                  <img src={img.src} alt={img.alt} loading="lazy" className="aspect-square w-full object-cover" />
                  <span className="surface-chrome absolute left-3 top-3 flex h-9 w-9 items-center justify-center rounded-full text-sm font-semibold text-denim">
                    {i + 1}
                  </span>
                </div>
                <h3 className="font-display text-2xl text-ivoire">{step.title}</h3>
                <p className="text-sm leading-relaxed text-ivoire/70">{step.text}</p>
              </Reveal>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

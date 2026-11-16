import { Reveal } from "@lf/ui/motion/Reveal";
import { getImage } from "../../lib/images";

const STEPS = [
  { key: "step-1", title: "Photographiez", text: "Prenez en photo le vêtement qui dort au fond de votre placard." },
  { key: "step-2", title: "L'IA analyse", text: "Notre IA identifie la matière et imagine les modèles possibles." },
  { key: "step-3", title: "Choisissez", text: "Sélectionnez votre forme, vos finitions et vos détails chromés." },
  { key: "step-4", title: "Recevez", text: "Votre sac unique est cousu à Bordeaux puis livré chez vous." },
] as const;

/** Section « Comment ça marche » : le parcours de personnalisation en 4 étapes. */
export function HowItWorks() {
  return (
    <section aria-labelledby="etapes-title" className="bg-poudre/30 py-20 md:py-28">
      <div className="mx-auto max-w-7xl px-5">
        <div className="mb-12 flex max-w-2xl flex-col gap-3 md:mb-16">
          <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-lilas-deep">Personnalisation</p>
          <h2 id="etapes-title" className="font-display text-4xl tracking-tight text-denim md:text-5xl">
            Comment ça marche
          </h2>
          <p className="text-denim/75">De votre vêtement oublié à votre sac signature, en quatre étapes.</p>
        </div>
        <ol className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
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
                <h3 className="font-display text-2xl text-denim">{step.title}</h3>
                <p className="text-sm leading-relaxed text-denim/75">{step.text}</p>
              </Reveal>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

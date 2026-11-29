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
    text: "Your one-of-a-kind bag is handcrafted in Boston and shipped straight to your door.",
  },
] as const;

/** Inclinaison et décalage « polaroïd » de chaque étape (zigzag). */
const TILTS = ["-rotate-[4deg]", "rotate-[3deg]", "-rotate-[2deg]"] as const;

/** "How it works" section: the customization journey in three steps. */
export function HowItWorks() {
  return (
    <section aria-labelledby="how-it-works-title" className="relative overflow-hidden bg-brume/40 py-20 md:py-28">
      <style>{`
        @keyframes lf-scan-move { 0% { top: -4rem; } 100% { top: 100%; } }
        @keyframes lf-scan-chip { 0%, 8% { opacity: 0; transform: translateX(6px); } 18%, 85% { opacity: 1; transform: none; } 100% { opacity: 0; } }
        @keyframes lf-path-flow { to { stroke-dashoffset: -48; } }
        @keyframes lf-how-float { from { transform: translateY(-6px) rotate(-8deg); } to { transform: translateY(6px) rotate(6deg); } }
        .lf-scan-line { animation: lf-scan-move 2.8s cubic-bezier(0.45, 0, 0.55, 1) infinite; }
        .lf-scan-chip { opacity: 0; animation: lf-scan-chip 5.6s ease infinite; }
        .lf-how-path { stroke-dasharray: 2 14; animation: lf-path-flow 1.6s linear infinite; }
        .lf-how-charm { animation: lf-how-float 3s ease-in-out infinite alternate; }
        @media (prefers-reduced-motion: reduce) {
          .lf-scan-line { display: none; }
          .lf-scan-chip { animation: none; opacity: 1; }
          .lf-how-path, .lf-how-charm { animation: none; }
        }
      `}</style>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 left-1/2 h-80 w-[44rem] -translate-x-1/2 rounded-full bg-lilas/10 blur-3xl"
      />
      <div className="relative mx-auto max-w-7xl px-5">
        <div className="mb-14 flex flex-col items-center gap-3 text-center md:mb-20">
          <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-lilas-deep">Customization</p>
          <h2 id="how-it-works-title" className="font-display text-4xl tracking-tight text-ivoire md:text-6xl">
            How it works
          </h2>
          <p className="max-w-md text-ivoire/70">From a forgotten garment to your signature bag, in three steps.</p>
        </div>

        <div className="relative">
          {/* Fil ondulé qui relie les trois étapes (grand écran) */}
          <svg
            aria-hidden="true"
            viewBox="0 0 1200 260"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-x-0 top-[22%] hidden h-64 w-full text-lilas/70 lg:block"
            fill="none"
          >
            <path
              className="lf-how-path"
              d="M120 70 C 260 -10, 360 230, 600 190 S 900 10, 1080 80"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </svg>

          {/* Charms flottants */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/charm-etoile.webp"
            alt=""
            aria-hidden="true"
            className="lf-how-charm pointer-events-none absolute left-[36%] -top-4 z-20 hidden w-16 drop-shadow-[0_10px_14px_rgba(0,0,0,0.45)] md:block"
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/charm-coeur.webp"
            alt=""
            aria-hidden="true"
            className="lf-how-charm pointer-events-none absolute right-[30%] bottom-2 z-20 hidden w-16 drop-shadow-[0_10px_14px_rgba(0,0,0,0.45)] md:block"
            style={{ animationDelay: "-1.5s" }}
          />

          <ol className="relative grid grid-cols-1 gap-14 sm:grid-cols-2 lg:grid-cols-3 lg:gap-12">
            {STEPS.map((step, i) => {
              const base = getImage(step.key);
              // Étape 2 : gros plan du tissu de l'étape 1 + effet « scan IA ».
              const isScan = step.key === "step-2";
              const img = isScan
                ? { src: "/photos/velvet-pink-heart-detail.webp", alt: "Close-up of pink velvet fabric being analyzed by our AI" }
                : base;
              return (
                <Reveal as="li" key={step.key} delay={i * 0.12} className={`group relative ${i === 1 ? "lg:mt-28" : ""}`}>
                  <div
                    className={`relative mx-auto max-w-[20rem] rounded-[1.25rem] bg-ivoire p-3 pb-4 shadow-[0_30px_60px_-20px_rgba(0,0,0,0.6)] transition duration-500 ease-out group-hover:rotate-0 group-hover:-translate-y-2 ${TILTS[i]}`}
                  >
                    <span className="text-chrome absolute -top-10 left-3 z-10 font-display text-7xl font-bold leading-none md:text-8xl">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <div className="relative overflow-hidden rounded-xl">
                      <img
                        src={img.src}
                        alt={img.alt}
                        loading="lazy"
                        className="aspect-[4/5] w-full object-cover transition duration-700 ease-out group-hover:scale-105"
                      />
                      {isScan && (
                        <div aria-hidden="true" className="absolute inset-0">
                          <span className="lf-scan-line absolute inset-x-0 h-16 bg-gradient-to-b from-transparent via-lilas/50 to-transparent" />
                          <div className="absolute right-3 top-3 flex flex-col items-end gap-1.5">
                            {["Velvet", "Pink", "Good condition"].map((t, k) => (
                              <span
                                key={t}
                                className="lf-scan-chip rounded-full bg-nuit/70 px-2.5 py-1 text-[10px] font-semibold text-ivoire backdrop-blur-md"
                                style={{ animationDelay: `${0.6 + k * 0.5}s` }}
                              >
                                <span className="mr-1 text-lilas">✓</span>
                                {t}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                    <p className="mt-3 text-center font-display text-lg italic text-denim">{step.title}</p>
                  </div>
                  <p className="mx-auto mt-6 max-w-xs text-center text-sm leading-relaxed text-ivoire/70">{step.text}</p>
                </Reveal>
              );
            })}
          </ol>
        </div>

        <div className="mt-16 flex justify-center">
          <a
            href="/personnaliser"
            className="group inline-flex items-center gap-2 rounded-full bg-lilas px-7 py-3.5 text-sm font-semibold text-denim shadow-[0_12px_30px_-10px_rgba(198,181,229,0.7)] transition hover:bg-lilas-deep hover:text-ivoire"
          >
            Start with your garment
            <span aria-hidden="true" className="transition-transform group-hover:translate-x-1">
              →
            </span>
          </a>
        </div>
      </div>
    </section>
  );
}

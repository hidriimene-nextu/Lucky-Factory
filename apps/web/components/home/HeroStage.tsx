"use client";

import { useEffect, useRef } from "react";
import { usePrefersReducedMotion } from "@lf/ui/motion/reduced";

/**
 * Scène 3D du Hero, reproduisant fidèlement la maquette de référence
 * (docs/Lucky_Factory.html, #stage3d) : un conteneur en perspective dont
 * l'inclinaison globale (rotateX/rotateY) suit la position du pointeur, et
 * à l'intérieur, des calques positionnés en absolu (mêmes pourcentages et
 * mêmes profondeurs --d/--z que la maquette) qui se déplacent chacun à leur
 * propre vitesse de parallaxe. Les trois grandes cartes photo flottent
 * doucement (mêmes images que le Hero jusqu'ici), les quatre breloques
 * chromées flottent et, pour deux d'entre elles, tournent en continu sur
 * elles-mêmes — exactement la combinaison .fl/.spin3d de la maquette.
 *
 * Le suivi du pointeur est lissé par interpolation (facteur 0.08, identique
 * à la maquette) via une boucle requestAnimationFrame qui écrit --px/--py
 * sur le conteneur ; désactivé si la personne préfère un mouvement réduit.
 */

interface PhotoLayer {
  kind: "photo";
  src: string;
  alt: string;
  testId?: string;
  style: React.CSSProperties;
}

interface CharmLayer {
  kind: "charm";
  path: string;
  label: string;
  spin?: "default" | "slow";
  testId?: string;
  style: React.CSSProperties;
}

type Layer = PhotoLayer | CharmLayer;

/** Styles communs à un calque : position + profondeur (--d/--z) + délai de flottement (--dl) + rotation tenue (--r). */
function layerStyle(opts: {
  left?: string;
  right?: string;
  top?: string;
  bottom?: string;
  width: string;
  height?: string;
  d: number;
  z: number;
  dl?: string;
  r?: string;
}): React.CSSProperties {
  return {
    left: opts.left,
    right: opts.right,
    top: opts.top,
    bottom: opts.bottom,
    width: opts.width,
    height: opts.height,
    ["--d" as string]: opts.d,
    ["--z" as string]: `${opts.z}px`,
    ["--dl" as string]: opts.dl ?? "0s",
    ["--r" as string]: opts.r ?? "0deg",
  };
}

const SPARKLE_PATH = "M12 0 14.5 9.5 24 12 14.5 14.5 12 24 9.5 14.5 0 12 9.5 9.5Z";
const HEART_PATH =
  "M12 21s-7-4.3-9.5-8.8C.6 8.3 2 4.3 6 4.3c2 0 3.4 1 4 2 .6-1 2-2 4-2 4 0 5.4 4 3.5 7.9C19 16.7 12 21 12 21Z";
const STAR_PATH = "M12 2l2.9 6.6 7.1.7-5.3 4.9 1.6 7-6.3-3.7-6.3 3.7 1.6-7L2 9.3l7.1-.7L12 2Z";
const GEM_PATH = "M12 2 22 9 12 22 2 9Z";

function makeLayers(hero: { src: string; alt: string }, sideA: { src: string; alt: string }, sideB: { src: string; alt: string }): Layer[] {
  return [
    {
      kind: "photo",
      src: hero.src,
      alt: hero.alt,
      testId: "hero-card",
      style: layerStyle({ left: "28%", top: "2%", width: "46%", height: "88%", d: 26, z: 40, r: "1deg" }),
    },
    {
      kind: "photo",
      src: sideA.src,
      alt: sideA.alt,
      testId: "hero-lifestyle-1",
      style: layerStyle({ left: "0%", top: "48%", width: "32%", height: "40%", d: 46, z: 90, dl: "-2s", r: "-3deg" }),
    },
    {
      kind: "photo",
      src: sideB.src,
      alt: sideB.alt,
      testId: "hero-lifestyle-2",
      style: layerStyle({ right: "0%", top: "6%", width: "32%", height: "30%", d: 40, z: 70, dl: "-4s", r: "3deg" }),
    },
    {
      kind: "charm",
      path: SPARKLE_PATH,
      label: "",
      spin: "default",
      testId: "hero-star",
      style: layerStyle({ left: "19%", top: "-2%", width: "15%", d: 70, z: 150, dl: "-1s" }),
    },
    {
      kind: "charm",
      path: HEART_PATH,
      label: "",
      style: layerStyle({ right: "2%", bottom: "8%", width: "13%", d: 64, z: 130, dl: "-3s", r: "8deg" }),
    },
    {
      kind: "charm",
      path: STAR_PATH,
      label: "",
      spin: "slow",
      style: layerStyle({ left: "2%", top: "18%", width: "15%", d: 56, z: 120, dl: "-5s", r: "-10deg" }),
    },
    {
      kind: "charm",
      path: GEM_PATH,
      label: "",
      style: layerStyle({ right: "12%", top: "40%", width: "15%", d: 50, z: 100, dl: "-6s", r: "-4deg" }),
    },
  ];
}

export function HeroStage({
  hero,
  sideA,
  sideB,
}: {
  hero: { src: string; alt: string };
  sideA: { src: string; alt: string };
  sideB: { src: string; alt: string };
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    if (reduced) return;
    const wrap = wrapRef.current;
    const stage = stageRef.current;
    if (!wrap || !stage) return;

    let tx = 0;
    let ty = 0;
    let px = 0;
    let py = 0;
    let frame = 0;

    const onPointerMove = (e: PointerEvent) => {
      const r = wrap.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
    };
    const onPointerLeave = () => {
      tx = 0;
      ty = 0;
    };

    const loop = () => {
      px += (tx - px) * 0.08;
      py += (ty - py) * 0.08;
      stage.style.setProperty("--px", px.toFixed(3));
      stage.style.setProperty("--py", py.toFixed(3));
      frame = requestAnimationFrame(loop);
    };

    wrap.addEventListener("pointermove", onPointerMove);
    wrap.addEventListener("pointerleave", onPointerLeave);
    frame = requestAnimationFrame(loop);

    return () => {
      wrap.removeEventListener("pointermove", onPointerMove);
      wrap.removeEventListener("pointerleave", onPointerLeave);
      cancelAnimationFrame(frame);
    };
  }, [reduced]);

  const layers = makeLayers(hero, sideA, sideB);

  return (
    <div
      ref={wrapRef}
      data-testid="hero-stage"
      className="hero-stage-wrap relative mx-auto h-[380px] w-full max-w-sm sm:h-[460px] md:h-[560px] md:max-w-none lg:h-[620px]"
    >
      <div ref={stageRef} className="hero-stage">
        {layers.map((layer, i) =>
          layer.kind === "photo" ? (
            <div key={i} className="hero-layer" style={layer.style}>
              <div
                data-testid={layer.testId}
                className="glass hero-float h-full w-full overflow-hidden rounded-2xl shadow-card md:rounded-[1.75rem]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={layer.src} alt={layer.alt} className="h-full w-full object-cover" />
              </div>
            </div>
          ) : (
            <div key={i} className="hero-layer" style={layer.style}>
              <div className="hero-float aspect-square w-full" data-testid={layer.testId}>
                <div
                  className={`h-full w-full ${layer.spin ? "hero-spin" : ""} ${layer.spin === "slow" ? "hero-spin-slow" : ""}`}
                >
                  <div
                    className="surface-chrome flex h-full w-full items-center justify-center rounded-full p-[22%]"
                    aria-hidden="true"
                  >
                    <svg viewBox="0 0 24 24" fill="#122C40" className="h-full w-full drop-shadow-sm">
                      <path d={layer.path} />
                    </svg>
                  </div>
                </div>
              </div>
            </div>
          ),
        )}
      </div>
    </div>
  );
}

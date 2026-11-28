"use client";

import { useEffect, useRef } from "react";
import { usePrefersReducedMotion } from "@lf/ui/motion/reduced";

/**
 * Scène 3D du Hero, reproduisant la maquette de référence
 * (docs/Lucky_Factory.html, #stage3d). Les pourcentages ci-dessous ne sont
 * pas repris du CSS de la maquette mais **mesurés directement sur son rendu
 * réel** (getBoundingClientRect de chaque data-img, rapporté à la boîte
 * #stageWrap) : la version précédente, basée sur une lecture du CSS brut,
 * donnait une composition bien plus éparse et des breloques en disque plat
 * bleu marine — rien à voir avec le collage dense de photos qui se
 * chevauchent et de breloques chromées brillantes de la maquette.
 *
 * Un conteneur en perspective incline légèrement toute la scène au pointeur
 * (--px/--py, lissées par rAF) ; chaque calque a sa propre profondeur de
 * parallaxe (--d) et son propre plan de profondeur (--z, translateZ), ce
 * qui agrandit optiquement les calques les plus proches de la caméra —
 * exactement ce qui, dans la maquette, fait que les petites photos et les
 * breloques semblent se superposer fortement à la grande photo centrale.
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
  /** Photo détourée (fond transparent) de la breloque chromée. */
  src: string;
  spin?: "default" | "slow";
  testId?: string;
  style: React.CSSProperties;
}

interface TagLayer {
  kind: "tag";
  testId?: string;
  style: React.CSSProperties;
}

type Layer = PhotoLayer | CharmLayer | TagLayer;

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

// Breloques chromées officielles (photos détourées, fond transparent).
const CHARM_STAR = "/brand/charm-etoile.webp";
const CHARM_FLOWER = "/brand/charm-fleur.webp";
const CHARM_HEART = "/brand/charm-coeur.webp";
// Étiquette tissée "Lucky Factory" (photo détourée).
const TAG_SRC = "/brand/etiquette.webp";

function makeLayers(
  hero: { src: string; alt: string },
  sideA: { src: string; alt: string },
  sideB: { src: string; alt: string },
): Layer[] {
  return [
    // --- Photos (mesurées : den_model / blk_carry / blk_product) ---
    {
      kind: "photo",
      src: hero.src,
      alt: hero.alt,
      testId: "hero-card",
      style: layerStyle({ left: "29%", top: "2%", width: "45%", height: "87%", d: 26, z: 40, r: "1deg" }),
    },
    {
      kind: "photo",
      src: sideA.src,
      alt: sideA.alt,
      testId: "hero-lifestyle-1",
      style: layerStyle({ left: "-3%", top: "43%", width: "34%", height: "46%", d: 46, z: 90, dl: "-2s", r: "-3deg" }),
    },
    {
      kind: "photo",
      src: sideB.src,
      alt: sideB.alt,
      testId: "hero-lifestyle-2",
      style: layerStyle({ right: "0%", top: "4%", width: "32%", height: "32%", d: 40, z: 70, dl: "-4s", r: "3deg" }),
    },
    // --- Breloques chromées (étoiles / fleur / cœur, photos officielles) ---
    {
      kind: "charm",
      src: CHARM_STAR,
      testId: "hero-star",
      style: layerStyle({ left: "15%", top: "-7%", width: "19%", height: "20%", d: 70, z: 150, dl: "-1s" }),
    },
    {
      kind: "charm",
      src: CHARM_FLOWER,
      spin: "slow",
      style: layerStyle({ left: "0%", top: "16%", width: "15%", height: "16%", d: 56, z: 120, dl: "-5s", r: "-10deg" }),
    },
    {
      kind: "charm",
      src: CHARM_HEART,
      style: layerStyle({ left: "86%", top: "79%", width: "16%", height: "14%", d: 64, z: 130, dl: "-3s", r: "8deg" }),
    },
    // --- Étiquette tissée "Lucky Factory" (ch_label) ---
    {
      kind: "tag",
      style: layerStyle({ left: "68%", top: "40%", width: "27%", d: 50, z: 100, dl: "-6s", r: "-6deg" }),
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
      className="hero-stage-wrap relative mx-auto mt-10 h-[360px] md:mt-0 w-full max-w-sm overflow-visible sm:h-[460px] md:h-[540px] md:max-w-none lg:h-[620px]"
    >
      <div ref={stageRef} className="hero-stage">
        {layers.map((layer, i) => {
          if (layer.kind === "photo") {
            return (
              <div key={i} className="hero-layer" style={layer.style}>
                <div
                  data-testid={layer.testId}
                  className="glass hero-float h-full w-full overflow-hidden rounded-2xl shadow-card md:rounded-[1.75rem]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={layer.src} alt={layer.alt} className="h-full w-full object-cover" />
                </div>
              </div>
            );
          }
          if (layer.kind === "charm") {
            return (
              <div key={i} className="hero-layer" style={layer.style}>
                <div className="hero-float h-full w-full" data-testid={layer.testId}>
                  <div
                    className={`h-full w-full ${layer.spin ? "hero-spin" : ""} ${layer.spin === "slow" ? "hero-spin-slow" : ""}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={layer.src}
                      alt=""
                      aria-hidden="true"
                      draggable={false}
                      className="h-full w-full object-contain"
                      style={{ filter: "drop-shadow(0 10px 14px rgba(0,0,0,.45))" }}
                    />
                  </div>
                </div>
              </div>
            );
          }
          // Étiquette tissée "Lucky Factory" (photo officielle détourée).
          return (
            <div key={i} className="hero-layer" style={layer.style}>
              <div className="hero-float w-full" data-testid="hero-tag">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={TAG_SRC}
                  alt=""
                  aria-hidden="true"
                  draggable={false}
                  className="h-auto w-full"
                  style={{ filter: "drop-shadow(0 8px 12px rgba(0,0,0,.4))" }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

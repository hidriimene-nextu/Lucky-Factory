"use client";

import { useEffect, useId, useRef } from "react";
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
  path: string;
  viewBox: string;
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

// Breloque "sparkle" (scintillement 4 branches, concave) — ch_sparkle dans la maquette.
const SPARKLE_PATH =
  "M12 0c.6 5.4 3.3 9.1 12 10.6-1 .2-1.9.4-2.8.7C15.1 12.9 12.9 15.1 12.3 21.2 12.2 21.4 12.1 21.4 12 21.4c-.1 0-.2 0-.3-.2C11.1 15.1 8.9 12.9 2.8 11.3 1.9 11 1 10.8 0 10.6 8.7 9.1 11.4 5.4 12 0Z";
// Étoile 5 branches — ch_star.
const STAR_PATH = "M12 2l2.9 6.6 7.1.7-5.3 4.9 1.6 7-6.3-3.7-6.3 3.7 1.6-7L2 9.3l7.1-.7L12 2Z";
// Cœur bombé, glossy — ch_heart.
const HEART_PATH =
  "M12 21.5S2.5 15 2.5 8.5C2.5 5 5 3 8 3c2 0 3.5 1.2 4 2.3C12.5 4.2 14 3 16 3c3 0 5.5 2 5.5 5.5 0 6.5-9.5 13-9.5 13Z";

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
    // --- Breloques chromées (mesurées : ch_sparkle / ch_star / ch_heart) ---
    {
      kind: "charm",
      path: SPARKLE_PATH,
      viewBox: "0 0 24 24",
      spin: "default",
      testId: "hero-star",
      style: layerStyle({ left: "19%", top: "-8%", width: "13%", height: "20%", d: 70, z: 150, dl: "-1s" }),
    },
    {
      kind: "charm",
      path: STAR_PATH,
      viewBox: "0 0 24 24",
      spin: "slow",
      style: layerStyle({ left: "0%", top: "16%", width: "15%", height: "16%", d: 56, z: 120, dl: "-5s", r: "-10deg" }),
    },
    {
      kind: "charm",
      path: HEART_PATH,
      viewBox: "0 0 24 24",
      style: layerStyle({ left: "86%", top: "79%", width: "16%", height: "14%", d: 64, z: 130, dl: "-3s", r: "8deg" }),
    },
    // --- Étiquette tissée "Lucky Factory" (ch_label) ---
    {
      kind: "tag",
      style: layerStyle({ left: "73%", top: "41%", width: "16%", height: "8%", d: 50, z: 100, dl: "-6s", r: "-6deg" }),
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
  const gradientId = `hero-chrome-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;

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
      className="hero-stage-wrap relative mx-auto h-[360px] w-full max-w-sm overflow-visible sm:h-[460px] md:h-[540px] md:max-w-none lg:h-[620px]"
    >
      {/* Dégradé chromé partagé par toutes les breloques (mêmes teintes que .text-chrome/.surface-chrome). */}
      <svg width="0" height="0" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id={gradientId} x1="15%" y1="0%" x2="85%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="30%" stopColor="#D9D9DD" />
            <stop offset="50%" stopColor="#9A9AA3" />
            <stop offset="70%" stopColor="#F2F2F4" />
            <stop offset="100%" stopColor="#B5B5BC" />
          </linearGradient>
        </defs>
      </svg>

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
                    <svg
                      viewBox={layer.viewBox}
                      aria-hidden="true"
                      className="h-full w-full"
                      style={{ filter: "drop-shadow(0 10px 14px rgba(0,0,0,.45))" }}
                    >
                      <path d={layer.path} fill={`url(#${gradientId})`} stroke="rgba(255,255,255,.5)" strokeWidth="0.3" />
                    </svg>
                  </div>
                </div>
              </div>
            );
          }
          // Étiquette tissée "Lucky Factory", comme ch_label dans la maquette.
          return (
            <div key={i} className="hero-layer" style={layer.style}>
              <div
                className="hero-float flex h-full w-full items-center justify-center rounded-sm bg-ivoire px-2 py-1 text-center shadow-card"
                style={{ filter: "drop-shadow(0 8px 12px rgba(0,0,0,.4))" }}
              >
                <span className="font-display text-[0.5rem] font-black italic leading-none text-denim sm:text-[0.6rem] md:text-xs">
                  Lucky Factory
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";

/** Les trois charms de la marque, placés à 120° les uns des autres sur l'orbite. */
const CHARMS = [
  { src: "/brand/charm-etoile.webp", angle: 0, delay: "0s" },
  { src: "/brand/charm-fleur.webp", angle: 120, delay: "-0.8s" },
  { src: "/brand/charm-coeur.webp", angle: 240, delay: "-1.6s" },
] as const;

export interface CharmLoaderProps {
  /** Libellé principal (annoncé aux lecteurs d'écran). */
  label: string;
  /** Petites phrases qui défilent sous le libellé. */
  hints?: string[];
  /** Coupe toutes les animations (préférence « réduire les animations »). */
  still?: boolean;
}

/**
 * Chargement « charms en orbite » : les charms étoile, fleur et cœur tournent
 * en 3D (CSS, perspective) autour d'un halo lilas, en flottant doucement et
 * en restant toujours face à l'écran.
 */
export function CharmLoader({ label, hints = [], still = false }: CharmLoaderProps) {
  const [hint, setHint] = useState(0);

  useEffect(() => {
    if (still || hints.length < 2) return;
    const id = setInterval(() => setHint((h) => (h + 1) % hints.length), 2600);
    return () => clearInterval(id);
  }, [still, hints.length]);

  return (
    <div
      role="status"
      aria-live="polite"
      data-still={still ? "true" : undefined}
      className="lf-charm-loader flex flex-col items-center gap-5 py-10 text-center"
    >
      <style>{`
        .lf-charm-loader .lf-stage { position: relative; width: 16rem; height: 11rem; perspective: 760px; }
        .lf-charm-loader .lf-ring {
          position: absolute; inset: 0; transform-style: preserve-3d;
          transform: rotateX(-16deg) rotateY(0deg);
          animation: lf-orbit 7s linear infinite;
        }
        .lf-charm-loader .lf-slot {
          position: absolute; left: 50%; top: 50%; width: 4.75rem; height: 4.75rem;
          margin: -2.375rem 0 0 -2.375rem; transform-style: preserve-3d;
          transform: rotateY(var(--a)) translateZ(6.25rem);
        }
        .lf-charm-loader .lf-face {
          width: 100%; height: 100%; transform-style: preserve-3d;
          transform: rotateY(calc(-1 * var(--a))) rotateX(16deg);
          animation: lf-face 7s linear infinite;
        }
        .lf-charm-loader .lf-face img {
          width: 100%; height: 100%; object-fit: contain;
          filter: drop-shadow(0 10px 14px rgba(18, 44, 64, 0.35)) drop-shadow(0 0 10px rgba(198, 181, 229, 0.55));
          animation: lf-bob 2.4s ease-in-out infinite alternate;
        }
        .lf-charm-loader .lf-core {
          position: absolute; left: 50%; top: 50%; width: 5.5rem; height: 5.5rem; margin: -2.75rem 0 0 -2.75rem;
          border-radius: 9999px;
          background: radial-gradient(circle at 35% 30%, #ffffff 0%, #e6dcf7 30%, #c6b5e5 58%, rgba(142, 116, 196, 0) 72%);
          filter: blur(1px);
          animation: lf-pulse 2.2s ease-in-out infinite;
        }
        .lf-charm-loader .lf-orbit-line {
          position: absolute; left: 50%; top: 50%; width: 12.5rem; height: 12.5rem; margin: -6.25rem 0 0 -6.25rem;
          border-radius: 9999px; border: 1px dashed rgba(142, 116, 196, 0.45);
          transform: rotateX(74deg);
        }
        .lf-charm-loader .lf-shadow {
          position: absolute; left: 50%; bottom: -0.25rem; width: 11rem; height: 1.4rem; margin-left: -5.5rem;
          border-radius: 9999px; background: radial-gradient(ellipse, rgba(18, 44, 64, 0.22), transparent 70%);
          animation: lf-pulse 2.2s ease-in-out infinite;
        }
        .lf-charm-loader .lf-hint { animation: lf-hint-in 0.5s ease both; }
        @keyframes lf-orbit { to { transform: rotateX(-16deg) rotateY(360deg); } }
        @keyframes lf-face {
          to { transform: rotateY(calc(-1 * var(--a) - 360deg)) rotateX(16deg); }
        }
        @keyframes lf-bob { from { transform: translateY(-6px) rotate(-6deg); } to { transform: translateY(6px) rotate(6deg); } }
        @keyframes lf-pulse { 0%, 100% { transform: scale(0.92); opacity: 0.85; } 50% { transform: scale(1.06); opacity: 1; } }
        @keyframes lf-hint-in { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: none; } }
        .lf-charm-loader[data-still] *, .lf-charm-loader[data-still] { animation: none !important; }
        @media (prefers-reduced-motion: reduce) { .lf-charm-loader * { animation: none !important; } }
      `}</style>

      <div className="lf-stage" aria-hidden="true">
        <div className="lf-shadow" />
        <div className="lf-orbit-line" />
        <div className="lf-core" />
        <div className="lf-ring">
          {CHARMS.map((c) => (
            <div key={c.src} className="lf-slot" style={{ ["--a" as string]: `${c.angle}deg` }}>
              <div className="lf-face" style={{ ["--a" as string]: `${c.angle}deg` }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={c.src} alt="" style={{ animationDelay: c.delay }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <p className="font-display text-xl text-denim">{label}</p>
        {hints.length > 0 && (
          <p key={hint} className="lf-hint mt-1 text-sm text-denim/60">
            {hints[hint]}
          </p>
        )}
      </div>
    </div>
  );
}

export default CharmLoader;

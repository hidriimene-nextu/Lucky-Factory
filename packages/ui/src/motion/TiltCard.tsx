"use client";

import { useEffect, useRef, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { gradients } from "../tokens";
import { usePrefersReducedMotion } from "./reduced";

export interface TiltCardProps {
  children?: ReactNode;
  /** Inclinaison maximale, en degrés. */
  max?: number;
  /** Perspective, en px. */
  perspective?: number;
  /** Affiche le reflet holographique. */
  glare?: boolean;
  className?: string;
  style?: CSSProperties;
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/**
 * Carte qui s'incline vers le pointeur. L'état est exposé via les variables CSS
 * --tilt-x/--tilt-y (degrés) et --glare-x/--glare-y (%), écrites directement
 * sur le DOM pour éviter un rendu React à chaque mouvement.
 */
export function TiltCard({
  children,
  max = 8,
  perspective = 900,
  glare = true,
  className,
  style,
}: TiltCardProps) {
  const reduced = usePrefersReducedMotion();
  const ref = useRef<HTMLDivElement>(null);

  const setVars = (tx: number, ty: number, gx: number, gy: number) => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--tilt-x", `${tx.toFixed(2)}deg`);
    el.style.setProperty("--tilt-y", `${ty.toFixed(2)}deg`);
    el.style.setProperty("--glare-x", `${gx.toFixed(1)}%`);
    el.style.setProperty("--glare-y", `${gy.toFixed(1)}%`);
  };

  // Repasse au neutre si le mouvement réduit est activé en cours de route.
  useEffect(() => {
    if (reduced) setVars(0, 0, 50, 50);
  }, [reduced]);

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (reduced) return;
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return;
    // Position relative de -0,5 à 0,5 par rapport au centre.
    const px = clamp((e.clientX - r.left) / r.width, 0, 1) - 0.5;
    const py = clamp((e.clientY - r.top) / r.height, 0, 1) - 0.5;
    // Rotation X : le haut s'éloigne quand le pointeur est en haut ; rotation Y : suit l'horizontale.
    const tiltX = clamp(-py * 2 * max, -max, max);
    const tiltY = clamp(px * 2 * max, -max, max);
    setVars(tiltX, tiltY, (px + 0.5) * 100, (py + 0.5) * 100);
  };

  const onPointerLeave = () => setVars(0, 0, 50, 50);

  const rootStyle = {
    "--tilt-x": "0deg",
    "--tilt-y": "0deg",
    "--glare-x": "50%",
    "--glare-y": "50%",
    position: "relative",
    transformStyle: "preserve-3d",
    transform: reduced
      ? undefined
      : `perspective(${perspective}px) rotateX(var(--tilt-x)) rotateY(var(--tilt-y))`,
    transition: "transform 200ms ease-out",
    ...style,
  } as CSSProperties;

  return (
    <div
      ref={ref}
      data-motion={reduced ? "off" : "on"}
      className={className}
      style={rootStyle}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
    >
      {children}
      {glare && !reduced && (
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: "inherit",
            pointerEvents: "none",
            mixBlendMode: "soft-light",
            opacity: 0.55,
            // Reflet : halo clair centré sur le pointeur, au-dessus du dégradé holographique.
            backgroundImage: `radial-gradient(circle at var(--glare-x) var(--glare-y), rgba(255,255,255,0.85) 0%, rgba(255,255,255,0) 55%), ${gradients.holo}`,
          }}
        />
      )}
    </div>
  );
}

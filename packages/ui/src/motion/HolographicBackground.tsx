"use client";

import type { CSSProperties, ReactNode } from "react";
import { usePrefersReducedMotion } from "./reduced";

export interface HolographicBackgroundProps {
  children?: ReactNode;
  /** Durée d'un cycle de dérive, en secondes. */
  duration?: number;
  className?: string;
  style?: CSSProperties;
}

/** Dégradé holographique étendu (lilas, poudre, ivoire, argent) pour permettre la dérive. */
const HOLO_DRIFT =
  "linear-gradient(120deg, #C6B5E5 0%, #C8D6EA 25%, #F5F1EB 50%, #D9D9DD 75%, #C6B5E5 100%)";

/**
 * Fond holographique décoratif : une couche absolue aria-hidden derrière le
 * contenu, animée par l'image-clé `lf-holo-drift` de motion.css (dérive lente
 * de teinte). Statique en mouvement réduit.
 */
export function HolographicBackground({
  children,
  duration = 18,
  className,
  style,
}: HolographicBackgroundProps) {
  const reduced = usePrefersReducedMotion();
  return (
    <div
      data-motion={reduced ? "off" : "on"}
      className={className}
      style={{ position: "relative", isolation: "isolate", ...style }}
    >
      <div
        aria-hidden="true"
        className="lf-holo-layer bg-holo"
        data-animated={reduced ? "false" : "true"}
        style={
          {
            position: "absolute",
            inset: 0,
            zIndex: -1,
            pointerEvents: "none",
            backgroundImage: HOLO_DRIFT,
            backgroundSize: reduced ? "100% 100%" : "300% 300%",
            "--holo-duration": `${duration}s`,
          } as CSSProperties
        }
      />
      {children}
    </div>
  );
}

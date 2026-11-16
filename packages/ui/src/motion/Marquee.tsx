"use client";

import type { CSSProperties, ReactNode } from "react";
import { usePrefersReducedMotion } from "./reduced";

export interface MarqueeProps {
  children?: ReactNode;
  /** Vitesse : durée d'un cycle complet, en secondes (plus petit = plus rapide). */
  speed?: number;
  /** Espace entre les éléments. */
  gap?: string;
  className?: string;
  style?: CSSProperties;
}

/**
 * Bandeau défilant en boucle. Le contenu est dupliqué (seconde copie
 * aria-hidden) et animé par l'image-clé `lf-marquee` de motion.css.
 * En mouvement réduit : une seule copie, statique.
 */
export function Marquee({ children, speed = 20, gap = "2rem", className, style }: MarqueeProps) {
  const reduced = usePrefersReducedMotion();
  const groupStyle: CSSProperties = { display: "flex", flexShrink: 0, gap, paddingRight: gap };

  return (
    <div
      data-motion={reduced ? "off" : "on"}
      className={["lf-marquee", className].filter(Boolean).join(" ")}
      style={{ overflow: "hidden", ...style }}
    >
      {reduced ? (
        <div style={{ ...groupStyle, flexWrap: "wrap" }}>{children}</div>
      ) : (
        <div
          className="lf-marquee-track"
          style={{ "--marquee-duration": `${speed}s` } as CSSProperties}
        >
          <div style={groupStyle}>{children}</div>
          <div style={groupStyle} aria-hidden="true">
            {children}
          </div>
        </div>
      )}
    </div>
  );
}

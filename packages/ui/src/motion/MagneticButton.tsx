"use client";

import { useEffect, useRef, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { usePrefersReducedMotion } from "./reduced";

export interface MagneticButtonProps {
  children?: ReactNode;
  /** Intensité de l'attraction (fraction de la distance au centre). */
  strength?: number;
  className?: string;
  style?: CSSProperties;
}

/**
 * Enveloppe « magnétique » : le contenu glisse vers le pointeur.
 * Le décalage est exposé via --mx/--my (px) et appliqué par transform ;
 * remis à zéro à la sortie du pointeur, désactivé en mouvement réduit.
 */
export function MagneticButton({ children, strength = 0.3, className, style }: MagneticButtonProps) {
  const reduced = usePrefersReducedMotion();
  const ref = useRef<HTMLDivElement>(null);

  const setVars = (x: number, y: number) => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--mx", `${x.toFixed(2)}px`);
    el.style.setProperty("--my", `${y.toFixed(2)}px`);
  };

  useEffect(() => {
    if (reduced) setVars(0, 0);
  }, [reduced]);

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (reduced) return;
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    setVars(dx * strength, dy * strength);
  };

  const onPointerLeave = () => setVars(0, 0);

  return (
    <div
      ref={ref}
      data-motion={reduced ? "off" : "on"}
      className={className}
      style={
        {
          "--mx": "0px",
          "--my": "0px",
          display: "inline-block",
          transform: reduced ? undefined : "translate3d(var(--mx), var(--my), 0)",
          transition: "transform 250ms cubic-bezier(0.22, 1, 0.36, 1)",
          ...style,
        } as CSSProperties
      }
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
    >
      {children}
    </div>
  );
}

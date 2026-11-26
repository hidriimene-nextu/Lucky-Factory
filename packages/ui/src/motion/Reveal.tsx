"use client";

import { useEffect, useRef, useState, type CSSProperties, type ElementType, type ReactNode } from "react";
import { usePrefersReducedMotion } from "./reduced";

export interface RevealProps {
  children?: ReactNode;
  /** Élément racine (div par défaut). */
  as?: ElementType;
  /** Délai avant l'apparition, en secondes. */
  delay?: number;
  /** Distance du glissement vers le haut, en px. */
  offset?: number;
  /** Durée de la transition, en secondes. */
  duration?: number;
  className?: string;
  style?: CSSProperties;
}

/**
 * Fait apparaître son contenu (fondu + glissement vers le haut) quand il entre
 * dans le viewport. Sans IntersectionObserver, le contenu est visible tout de suite ;
 * en mouvement réduit, aucun style de masquage n'est appliqué.
 */
export function Reveal({
  children,
  as: Tag = "div",
  delay = 0,
  offset = 24,
  duration = 0.6,
  className,
  style,
}: RevealProps) {
  const reduced = usePrefersReducedMotion();
  const ref = useRef<HTMLElement | null>(null);
  // Toujours masqué au rendu initial (serveur ET premier rendu client), pour
  // que les deux soient identiques et que l'hydratation ne détecte aucune
  // différence. L'effet ci-dessous décide ensuite, une fois monté côté
  // client, s'il faut révéler tout de suite (pas d'IntersectionObserver) ou
  // au passage dans le viewport.
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (reduced || visible) return;
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          io.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [reduced, visible]);

  const motionStyle: CSSProperties = reduced
    ? {}
    : {
        opacity: visible ? 1 : 0,
        transform: visible ? "none" : `translate3d(0, ${offset}px, 0)`,
        transition: `opacity ${duration}s ease-out ${delay}s, transform ${duration}s cubic-bezier(0.22, 1, 0.36, 1) ${delay}s`,
        willChange: visible ? undefined : "opacity, transform",
      };

  return (
    <Tag
      ref={ref}
      data-motion={reduced ? "off" : "on"}
      className={className}
      style={{ ...style, ...motionStyle }}
    >
      {children}
    </Tag>
  );
}

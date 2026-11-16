"use client";
/**
 * Objets chromés flottants (étoile, cœur, fleur).
 * Rend d'abord le visuel SVG statique (SSR + jsdom), puis, une fois monté
 * côté client, bascule vers la scène WebGL si l'environnement le permet.
 * Le code 3D est chargé à la demande (React.lazy) pour ne jamais être
 * embarqué côté serveur.
 */
import React, { Suspense, lazy, useEffect, useState } from "react";
import { ChromeFallback } from "./ChromeFallback";
import { shouldRender3D } from "./support";
import type { ShapeKind } from "./layout";

export interface FloatingObjectsProps {
  className?: string;
  /** Nombre d'objets dans la scène. */
  density?: number;
  /** Active la parallaxe au pointeur. */
  interactive?: boolean;
  /** Formes autorisées (cycle). */
  shapes?: ShapeKind[];
  /** Graine du placement. */
  seed?: number;
}

// Import dynamique : three / R3F ne sont chargés que côté client.
const FloatingCanvas = lazy(() => import("./FloatingCanvas"));

const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";

/** Préférence « réduire les animations », robuste si matchMedia est absent. */
function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mql = window.matchMedia(REDUCED_QUERY);
    if (!mql) return;
    setReduced(Boolean(mql.matches));
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    if (typeof mql.addEventListener === "function") {
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    }
    if (typeof mql.addListener === "function") {
      mql.addListener(onChange);
      return () => mql.removeListener(onChange);
    }
    return undefined;
  }, []);
  return reduced;
}

/** Lecture synchrone de la préférence, pour décider dès le montage. */
function readReducedMotion(): boolean {
  try {
    return typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? Boolean(window.matchMedia(REDUCED_QUERY)?.matches)
      : false;
  } catch {
    return false;
  }
}

export function FloatingObjects({
  className,
  density = 9,
  interactive = false,
  shapes,
  seed = 42,
}: FloatingObjectsProps): React.JSX.Element {
  const reducedPref = usePrefersReducedMotion();
  const [use3D, setUse3D] = useState(false);

  // Décision après montage (fenêtre disponible), réévaluée au redimensionnement.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const decide = () =>
      setUse3D(
        shouldRender3D({ reducedMotion: reducedPref || readReducedMotion(), width: window.innerWidth }),
      );
    decide();
    window.addEventListener("resize", decide);
    return () => window.removeEventListener("resize", decide);
  }, [reducedPref]);

  if (!use3D) {
    return (
      <div className={className} data-render="fallback">
        <ChromeFallback />
      </div>
    );
  }

  return (
    <div className={className} data-render="webgl" style={{ position: "relative" }}>
      <Suspense fallback={<ChromeFallback />}>
        <FloatingCanvas density={density} interactive={interactive} shapes={shapes} seed={seed} />
      </Suspense>
    </div>
  );
}

export default FloatingObjects;

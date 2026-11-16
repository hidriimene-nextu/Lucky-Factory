"use client";

import { useSyncExternalStore } from "react";

/** Requête média standard pour la préférence « mouvement réduit ». */
export const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

/** Récupère la MediaQueryList, ou null si matchMedia est indisponible (SSR, vieux navigateurs, tests). */
function getMql(): MediaQueryList | null {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return null;
  try {
    return window.matchMedia(REDUCED_MOTION_QUERY);
  } catch {
    return null;
  }
}

function subscribe(onChange: () => void): () => void {
  const mql = getMql();
  if (!mql) return () => {};
  // Prise en charge de l'API moderne et de l'ancienne (Safari < 14).
  if (typeof mql.addEventListener === "function") {
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }
  if (typeof mql.addListener === "function") {
    mql.addListener(onChange);
    return () => mql.removeListener(onChange);
  }
  return () => {};
}

const getSnapshot = (): boolean => getMql()?.matches ?? false;
// Côté serveur, on suppose que le mouvement est autorisé.
const getServerSnapshot = (): boolean => false;

/**
 * Renvoie true si l'utilisateur préfère un mouvement réduit.
 * Se met à jour en direct et ne lève jamais d'erreur sans matchMedia.
 */
export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

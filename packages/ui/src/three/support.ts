/**
 * Détection des capacités : la 3D n'est rendue que si WebGL est disponible,
 * que l'utilisateur n'a pas demandé à réduire les animations et que
 * l'écran est assez large.
 */

/** Largeur minimale (px) pour afficher la scène 3D. */
export const MIN_3D_WIDTH = 640;

/** Vrai si un contexte WebGL2 ou WebGL peut être créé. */
export function canUseWebGL(): boolean {
  if (typeof window === "undefined" || typeof document === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    const gl =
      (canvas.getContext("webgl2") as RenderingContext | null) ??
      (canvas.getContext("webgl") as RenderingContext | null);
    return gl != null;
  } catch {
    // jsdom ou navigateur restreint : getContext peut lever une exception.
    return false;
  }
}

export interface Render3DContext {
  reducedMotion: boolean;
  width: number;
}

/** Décide s'il faut rendre la scène WebGL ou le visuel statique. */
export function shouldRender3D({ reducedMotion, width }: Render3DContext): boolean {
  if (reducedMotion) return false;
  if (!Number.isFinite(width) || width < MIN_3D_WIDTH) return false;
  return canUseWebGL();
}

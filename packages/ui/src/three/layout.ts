/**
 * Placement déterministe des objets flottants (même graine => même scène),
 * pour éviter les différences entre rendus et faciliter les tests.
 */

export type ShapeKind = "star" | "heart" | "flower";

export interface LayoutObject {
  shape: ShapeKind;
  position: [number, number, number];
  rotation: [number, number, number];
  scale: number;
  /** Phase de l'animation de flottaison. */
  phase: number;
  /** Vitesse relative de l'animation. */
  speed: number;
}

export const SHAPES: readonly ShapeKind[] = ["star", "heart", "flower"];

/** Générateur pseudo-aléatoire mulberry32. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Répartit `count` objets dans le volume ±3.6 x, ±2.2 y, ±1.8 z.
 * Les formes alternent étoile / cœur / fleur (décalage selon la graine).
 */
export function layoutObjects(
  count: number,
  seed = 42,
  shapes: readonly ShapeKind[] = SHAPES,
): LayoutObject[] {
  const n = Math.max(0, Math.floor(count));
  const pool = shapes.length > 0 ? shapes : SHAPES;
  const rand = mulberry32(seed);
  const range = (min: number, max: number) => min + rand() * (max - min);
  const offset = Math.floor(rand() * pool.length);
  const out: LayoutObject[] = [];
  for (let i = 0; i < n; i++) {
    out.push({
      shape: pool[(i + offset) % pool.length]!,
      position: [range(-3.6, 3.6), range(-2.2, 2.2), range(-1.8, 1.8)],
      rotation: [range(-0.6, 0.6), range(-Math.PI, Math.PI), range(-0.8, 0.8)],
      scale: range(0.35, 1.1),
      phase: range(0, Math.PI * 2),
      speed: range(0.6, 1.4),
    });
  }
  return out;
}

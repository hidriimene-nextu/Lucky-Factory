/**
 * Géométries procédurales de la charte Lucky Factory : étoile scintillante,
 * cœur et fleur « ballon ». Chaque forme est un THREE.Shape extrudé avec un
 * biseau généreux pour obtenir un aspect gonflé façon ballon chromé.
 * Aucune ressource externe : tout est calculé ici.
 */
import * as THREE from "three";

export interface StarOptions {
  /** Nombre de branches (4 = étincelle de la charte). */
  points?: number;
  /** Rayon des pointes. */
  outer?: number;
  /** Rayon des creux entre les branches. */
  inner?: number;
  /** Épaisseur d'extrusion. */
  depth?: number;
}

export interface HeartOptions {
  /** Taille globale (hauteur ≈ size). */
  size?: number;
  /** Épaisseur d'extrusion. */
  depth?: number;
}

export interface FlowerOptions {
  /** Nombre de pétales. */
  petals?: number;
  /** Rayon global. */
  size?: number;
  /** Épaisseur d'extrusion. */
  depth?: number;
}

/** Extrude une forme avec un biseau « gonflé », puis la centre et calcule les normales. */
function inflate(shape: THREE.Shape, depth: number, scale: number): THREE.BufferGeometry {
  // Le biseau est proportionnel à la taille pour garder un rendu bombé.
  const bevel = Math.max(0.02, 0.12 * scale);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    steps: 1,
    curveSegments: 24,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.8,
    bevelOffset: 0,
    bevelSegments: 8,
  });
  geometry.center();
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

/**
 * Étoile scintillante à côtés concaves : chaque côté est une courbe
 * quadratique dont le point de contrôle est tiré vers le centre.
 */
export function createStarGeometry(options: StarOptions = {}): THREE.BufferGeometry {
  const { points = 4, outer = 1, inner = 0.32, depth = 0.25 } = options;
  const n = Math.max(2, Math.floor(points));
  const shape = new THREE.Shape();
  const step = (Math.PI * 2) / n;
  // Première pointe orientée vers le haut.
  const tip = (i: number): [number, number] => {
    const a = Math.PI / 2 + i * step;
    return [Math.cos(a) * outer, Math.sin(a) * outer];
  };
  const [x0, y0] = tip(0);
  shape.moveTo(x0, y0);
  for (let i = 0; i < n; i++) {
    const mid = Math.PI / 2 + (i + 0.5) * step;
    // Point de contrôle à l'intérieur du rayon « inner » : côtés bien creusés.
    const c = inner * 0.6;
    const [x, y] = tip(i + 1);
    shape.quadraticCurveTo(Math.cos(mid) * c, Math.sin(mid) * c, x, y);
  }
  shape.closePath();
  return inflate(shape, depth, outer);
}

/** Cœur dodu, construit à partir de courbes de Bézier cubiques. */
export function createHeartGeometry(options: HeartOptions = {}): THREE.BufferGeometry {
  const { size = 1, depth = 0.3 } = options;
  const s = size;
  const shape = new THREE.Shape();
  // Pointe basse en (0, -0.5s), creux haut en (0, 0.25s).
  shape.moveTo(0, -0.5 * s);
  shape.bezierCurveTo(-0.15 * s, -0.35 * s, -0.55 * s, -0.1 * s, -0.55 * s, 0.17 * s);
  shape.bezierCurveTo(-0.55 * s, 0.4 * s, -0.38 * s, 0.5 * s, -0.25 * s, 0.5 * s);
  shape.bezierCurveTo(-0.1 * s, 0.5 * s, 0, 0.4 * s, 0, 0.27 * s);
  shape.bezierCurveTo(0, 0.4 * s, 0.1 * s, 0.5 * s, 0.25 * s, 0.5 * s);
  shape.bezierCurveTo(0.38 * s, 0.5 * s, 0.55 * s, 0.4 * s, 0.55 * s, 0.17 * s);
  shape.bezierCurveTo(0.55 * s, -0.1 * s, 0.15 * s, -0.35 * s, 0, -0.5 * s);
  shape.closePath();
  return inflate(shape, depth, s);
}

/**
 * Fleur aux pétales arrondis « ballon » : chaque pétale est une boucle
 * cubique qui part du cœur, s'élargit puis revient.
 */
export function createFlowerGeometry(options: FlowerOptions = {}): THREE.BufferGeometry {
  const { petals = 5, size = 1, depth = 0.25 } = options;
  const n = Math.max(3, Math.floor(petals));
  const step = (Math.PI * 2) / n;
  const core = size * 0.3; // rayon du cœur de la fleur
  const reach = size * 1.15; // portée des poignées de Bézier
  const spread = step * 0.62; // ouverture angulaire des pétales
  const polar = (a: number, r: number): [number, number] => [Math.cos(a) * r, Math.sin(a) * r];

  const shape = new THREE.Shape();
  const start = polar(Math.PI / 2 - step / 2, core);
  shape.moveTo(start[0], start[1]);
  for (let i = 0; i < n; i++) {
    const center = Math.PI / 2 + i * step;
    const a1 = center + step / 2;
    const [c1x, c1y] = polar(center - spread, reach);
    const [c2x, c2y] = polar(center + spread, reach);
    const [ex, ey] = polar(a1, core);
    shape.bezierCurveTo(c1x, c1y, c2x, c2y, ex, ey);
  }
  shape.closePath();
  return inflate(shape, depth, size);
}

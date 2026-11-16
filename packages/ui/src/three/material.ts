/**
 * Matériau chrome irisé façon ballon métallisé : métal parfait, très peu
 * rugueux, vernis transparent et reflets nacrés (iridescence).
 */
import * as THREE from "three";

export interface ChromeMaterialOptions {
  /** Teinte optionnelle (ex. lilas « #C6B5E5 »). Par défaut : argent presque blanc. */
  tint?: THREE.ColorRepresentation;
}

/** Argent clair par défaut. */
const DEFAULT_SILVER = "#EDEDF2";

export function createChromeMaterial(options: ChromeMaterialOptions = {}): THREE.MeshPhysicalMaterial {
  const { tint = DEFAULT_SILVER } = options;
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(tint),
    metalness: 1,
    roughness: 0.12,
    iridescence: 0.8,
    iridescenceIOR: 1.3,
    iridescenceThicknessRange: [100, 400],
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.2,
  });
}

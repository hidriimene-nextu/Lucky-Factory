/**
 * Accès aux visuels générés (voir scripts/generate-images.ts).
 * Le manifeste est importé statiquement : aucune lecture disque à l'exécution.
 */
import manifestJson from "../public/generated/manifest.json";

/** Entrée d'image : chemin public, texte alternatif (FR), image réelle ou placeholder. */
export interface ImageEntry {
  src: string;
  alt: string;
  generated: boolean;
}

const manifest = manifestJson as Record<string, ImageEntry>;

/** Entrée de secours si même le placeholder manquait au manifeste. */
const FALLBACK: ImageEntry = {
  src: "/generated/placeholder.svg",
  alt: "Visuel Lucky Factory à venir",
  generated: false,
};

/** Renvoie l'image associée à une clé, ou le placeholder si la clé est inconnue. */
export function getImage(key: string): ImageEntry {
  return manifest[key] ?? manifest.placeholder ?? FALLBACK;
}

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
  alt: "Lucky Factory visual coming soon",
  generated: false,
};

/**
 * Renvoie l'image associée à une clé, ou le placeholder si la clé est inconnue.
 *
 * Les `image_keys` des produits sont suffixés ("lucky-denim-indigo-1",
 * "-2", ...) pour permettre plusieurs vignettes par produit, mais le
 * manifeste ne contient aujourd'hui qu'une seule image par produit, sous
 * la clé "nue" (sans suffixe). Si la clé exacte est absente, on retire un
 * suffixe numérique final et on retente avant de retomber sur le
 * placeholder, afin que les fiches produit affichent la vraie photo au
 * lieu d'un visuel "à venir" générique.
 */
export function getImage(key: string): ImageEntry {
  if (manifest[key]) return manifest[key];
  const base = key.replace(/-\d+$/, "");
  if (base !== key && manifest[base]) return manifest[base];
  return manifest.placeholder ?? FALLBACK;
}

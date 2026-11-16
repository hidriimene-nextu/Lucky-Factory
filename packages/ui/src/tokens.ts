/**
 * Jetons de design Lucky Factory — charte premium, Y2K revisité
 * (denim, lilas, chrome). Source de vérité partagée avec styles.css :
 * toute valeur modifiée ici doit l'être aussi dans le bloc @theme.
 */

/** Palette de couleurs de la marque. */
export const colors = {
  /** Bleu denim profond — couleur principale, texte. */
  denim: "#122C40",
  /** Bleu poudré — surfaces douces. */
  poudre: "#C8D6EA",
  /** Ivoire — fond de page. */
  ivoire: "#F5F1EB",
  /** Argent — accents métalliques, bordures. */
  argent: "#D9D9DD",
  /** Lilas — accent signature. */
  lilas: "#C6B5E5",
  /** Denim éclairci — survols, états secondaires. */
  denimLight: "#2F5677",
  /** Lilas soutenu — accent contrasté, focus. */
  lilasDeep: "#8E74C4",
  /** Encre — texte très foncé. */
  ink: "#0A1824",
} as const;

/** Familles typographiques (avec polices de repli). */
export const fonts = {
  /** Titres. */
  display: '"Neue Haas Grotesk Display", "Inter Tight", system-ui, sans-serif',
  /** Texte courant. */
  body: '"Space Grotesk", system-ui, -apple-system, "Segoe UI", sans-serif',
} as const;

/** Rayons d'arrondi. */
export const radii = {
  sm: "6px",
  md: "12px",
  lg: "24px",
  pill: "9999px",
} as const;

/** Ombres portées. */
export const shadows = {
  /** Ombre légère et diffuse. */
  soft: "0 2px 12px rgba(18, 44, 64, 0.08)",
  /** Ombre de carte. */
  card: "0 10px 30px -12px rgba(18, 44, 64, 0.25)",
  /** Reflet chromé : liseré clair + ombre métallique. */
  chrome:
    "inset 0 1px 0 rgba(255, 255, 255, 0.9), inset 0 -1px 0 rgba(0, 0, 0, 0.08), 0 6px 18px -8px rgba(18, 44, 64, 0.35)",
} as const;

/** Dégradés signature. */
export const gradients = {
  /** Holographique : lilas, poudre, ivoire, argent. */
  holo: "linear-gradient(135deg, #C6B5E5 0%, #C8D6EA 35%, #F5F1EB 65%, #D9D9DD 100%)",
  /** Chrome métallique : argent, blanc et gris. */
  chrome:
    "linear-gradient(180deg, #FFFFFF 0%, #D9D9DD 30%, #9A9AA3 50%, #F2F2F4 70%, #B5B5BC 100%)",
} as const;

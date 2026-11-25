import type { CSSProperties } from "react";

/**
 * Pale, readable swatch colors for the fabric colors seen across the
 * catalogue (product detail's Color row and the catalog filter's Color
 * dots). Shared in one place so both pick the same hue for a given color
 * name.
 */
export const SWATCH_COLORS: Record<string, string> = {
  // Aligné sur le bleu denim de la charte (--color-denim / tokens.denim),
  // pour que la pastille de couleur "indigo" (jean brut) corresponde au
  // vrai bleu denim utilisé partout ailleurs sur le site.
  indigo: "#122C40",
  "glacier blue": "#a9cfe3",
  black: "#1c1c1f",
  burgundy: "#6d1b2c",
  silver: "#c6c6cd",
  lilac: "#c6b5e5",
  camel: "#b98a52",
  ecru: "#ece4d3",
  "powder pink": "#eccfd6",
  cream: "#f3ecd9",
  multicolour: "linear-gradient(135deg,#c6b5e5,#a9cfe3,#eccfd6)",
  grey: "#9a9aa3",
  blue: "#4a6fa5",
  olive: "#6b6b3f",
};

/** Resolves a color name to an inline style (plain fill or a gradient for "multicolour"). */
export function swatchStyle(color: string): CSSProperties {
  const value = SWATCH_COLORS[color] ?? "#d9d9dd";
  return value.startsWith("linear-gradient") ? { backgroundImage: value } : { backgroundColor: value };
}

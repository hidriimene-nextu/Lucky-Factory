import type { Material } from "@lf/core/schemas";

// Single shared formatter (en-IE, euros): symbol first, dot decimals, comma thousands.
const euroFormatter = new Intl.NumberFormat("en-IE", {
  style: "currency",
  currency: "EUR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Formats an amount in cents, e.g. 12950 -> "€129.50". */
export function formatPrice(cents: number): string {
  return euroFormatter.format(cents / 100);
}

/** English labels shown for each material. */
export const MATERIAL_LABELS: Record<Material, string> = {
  jean: "Denim",
  velours: "Velvet",
  tweed: "Tweed",
  daim: "Suede",
  lin: "Linen",
  coton: "Cotton",
  "simili-cuir": "Faux leather",
  motif: "Pattern",
  autre: "Other",
};

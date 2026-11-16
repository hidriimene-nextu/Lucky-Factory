import type { Material } from "@lf/core/schemas";

// Formateur unique (fr-FR, euros) réutilisé pour éviter de le recréer à chaque appel.
const euroFormatter = new Intl.NumberFormat("fr-FR", {
  style: "currency",
  currency: "EUR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Formate un montant exprimé en centimes, ex. 12950 → « 129,50 € ». */
export function formatPrice(cents: number): string {
  return euroFormatter.format(cents / 100);
}

/** Libellés français affichés pour chaque matière. */
export const MATERIAL_LABELS: Record<Material, string> = {
  jean: "Jean",
  velours: "Velours",
  tweed: "Tweed",
  daim: "Daim",
  lin: "Lin",
  coton: "Coton",
  "simili-cuir": "Simili cuir",
  motif: "Motif",
  autre: "Autre",
};

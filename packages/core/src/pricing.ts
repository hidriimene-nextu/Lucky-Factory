import type { BagModel, FabricTier, ShippingMethod } from "@lf/core/schemas";

/** Prix minimum d'un sac personnalisé (en centimes) : aucun sac Lucky Factory sous 250 $. */
export const MIN_CUSTOM_PRICE = 25000;

/** Prix maximum d'un sac personnalisé (en centimes). */
export const MAX_CUSTOM_PRICE = 45000;

/** Supplément appliqué selon la gamme de tissu (en centimes). */
export const TIER_SURCHARGE: Readonly<Record<FabricTier, number>> = {
  // Tarif unique : 250 $ quel que soit le tissu (aucun supplément de gamme).
  standard: 0,
  rare: 0,
  precieux: 0,
};

/** Prix unique de chaque option (en centimes) : 15 $. */
export const OPTION_PRICE = 1500;

/** Prix des détails de personnalisation disponibles (en centimes). */
export const DETAIL_PRICES: Readonly<Record<string, number>> = {
  clous: OPTION_PRICE,
  charms: OPTION_PRICE,
  "chaine-argent": OPTION_PRICE,
  ruban: OPTION_PRICE,
  "broderie-initiales": OPTION_PRICE,
  "doublure-satin": OPTION_PRICE,
  "poche-interieure": OPTION_PRICE,
};

/** Options de personnalisation choisies par le client. */
export interface CustomOptions {
  /** Type d'anses choisi ; doit figurer dans `handleOptions` du modèle. */
  anses: string;
  /** Identifiants des détails ajoutés (les doublons sont comptés une seule fois). */
  details: readonly string[];
}

/**
 * Calcule le prix d'un sac personnalisé, en centimes entiers.
 *
 * Prix = max(prix de base, MIN_CUSTOM_PRICE) + supplément de gamme + somme des
 * détails uniques, plafonné à MAX_CUSTOM_PRICE.
 *
 * @throws {Error} si les anses ne sont pas proposées par le modèle ou si un détail est inconnu.
 */
export function computeCustomPrice(
  model: Pick<BagModel, "basePrice" | "handleOptions">,
  tier: FabricTier,
  options: CustomOptions,
): number {
  if (!model.handleOptions.includes(options.anses)) {
    throw new Error(`Anses non disponibles pour ce modèle : « ${options.anses} »`);
  }
  const surcharge = TIER_SURCHARGE[tier];
  if (surcharge === undefined) {
    throw new Error(`Gamme de tissu inconnue : « ${String(tier)} »`);
  }
  let detailsTotal = 0;
  for (const detail of new Set(options.details)) {
    if (!Object.prototype.hasOwnProperty.call(DETAIL_PRICES, detail)) {
      throw new Error(`Détail de personnalisation inconnu : « ${detail} »`);
    }
    detailsTotal += DETAIL_PRICES[detail] as number;
  }
  // Le prix de base n'est jamais sous 250 $ ; les options s'ajoutent PAR-DESSUS.
  const base = Math.max(MIN_CUSTOM_PRICE, model.basePrice);
  const raw = Math.round(base + surcharge + detailsTotal);
  return Math.min(MAX_CUSTOM_PRICE, raw);
}

/** Seuil de sous-total (en centimes) à partir duquel la livraison est offerte. */
export const FREE_SHIPPING_THRESHOLD = 29500;

/** Tarifs de livraison (en centimes) : France et reste de l'UE. */
export const SHIPPING_RATES = { FR: 690, EU: 1190 } as const;

/** Tarifs de livraison express (en centimes) : France et reste de l'UE. Jamais offerte. */
export const EXPRESS_RATES = { FR: 1290, EU: 1890 } as const;

/** Codes ISO 3166-1 alpha-2 des 27 États membres de l'Union européenne. */
export const EU_COUNTRIES: ReadonlySet<string> = new Set([
  "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE",
  "IT", "LV", "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES", "SE",
]);

/**
 * Calcule les frais de livraison, en centimes entiers.
 *
 * Le code pays est insensible à la casse. En mode standard, livraison offerte
 * dès que le sous-total atteint FREE_SHIPPING_THRESHOLD ; sinon tarif France
 * ou tarif UE. En mode express, le tarif EXPRESS_RATES s'applique toujours.
 *
 * @throws {Error} si le pays ne fait pas partie de l'Union européenne.
 */
export function shippingCost(country: string, subtotal: number, method: ShippingMethod = "standard"): number {
  const code = country.trim().toUpperCase();
  if (!EU_COUNTRIES.has(code)) {
    throw new Error(`Livraison non disponible pour ce pays : « ${country} »`);
  }
  if (method === "express") return code === "FR" ? EXPRESS_RATES.FR : EXPRESS_RATES.EU;
  if (subtotal >= FREE_SHIPPING_THRESHOLD) return 0;
  return code === "FR" ? SHIPPING_RATES.FR : SHIPPING_RATES.EU;
}

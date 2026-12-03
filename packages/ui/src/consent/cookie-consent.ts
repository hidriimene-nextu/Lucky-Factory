import { z } from "zod";

/**
 * Consentement cookies (RGPD / recommandations CNIL).
 *
 * - Les cookies essentiels (panier, session, création du sac, paiement) ne
 *   demandent pas de consentement et ne figurent donc pas ici.
 * - Deux catégories facultatives : mesure d'audience et réseaux sociaux / pub.
 *   Elles sont refusées par défaut.
 * - Le choix est gardé dans le localStorage (`lf-cookie-consent`) pendant
 *   6 mois, puis redemandé (durée recommandée par la CNIL).
 *
 * Avant de charger un outil facultatif (Google Analytics, pixel Meta / TikTok,
 * Pinterest Tag…), vérifier `hasConsent("analytics")` ou
 * `hasConsent("marketing")`, et écouter `COOKIE_CONSENT_CHANGED_EVENT`.
 */

/** Clé localStorage du choix cookies. */
export const COOKIE_CONSENT_STORAGE_KEY = "lf-cookie-consent";

/** À incrémenter si les catégories changent : le choix sera redemandé. */
export const COOKIE_CONSENT_VERSION = 1;

/** Durée de validité du choix : 6 mois. */
export const COOKIE_CONSENT_MAX_AGE_MS = 182 * 24 * 60 * 60 * 1000;

/** Événement pour rouvrir le panneau (lien « Manage cookies » du footer). */
export const OPEN_COOKIE_SETTINGS_EVENT = "lf:open-cookie-settings";

/** Événement émis après chaque enregistrement du choix (detail = CookieConsent). */
export const COOKIE_CONSENT_CHANGED_EVENT = "lf:cookie-consent-changed";

export type OptionalCookieCategory = "analytics" | "marketing";

export interface CookieChoices {
  analytics: boolean;
  marketing: boolean;
}

const consentSchema = z.object({
  version: z.number().int(),
  decidedAt: z.number(),
  analytics: z.boolean(),
  marketing: z.boolean(),
});

export type CookieConsent = z.infer<typeof consentSchema>;

/** Choix par défaut : tout facultatif refusé. */
export const NO_OPTIONAL_COOKIES: CookieChoices = { analytics: false, marketing: false };

/**
 * Lit un choix enregistré. Renvoie null s'il est absent, invalide, d'une
 * ancienne version ou expiré : il faut alors redemander.
 */
export function parseConsent(raw: string | null, now: number = Date.now()): CookieConsent | null {
  if (!raw) return null;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  const parsed = consentSchema.safeParse(data);
  if (!parsed.success) return null;
  const consent = parsed.data;
  if (consent.version !== COOKIE_CONSENT_VERSION) return null;
  if (consent.decidedAt > now || now - consent.decidedAt > COOKIE_CONSENT_MAX_AGE_MS) return null;
  return consent;
}

/** Choix courant du visiteur, ou null s'il n'a pas encore choisi. */
export function readConsent(now: number = Date.now()): CookieConsent | null {
  if (typeof window === "undefined") return null;
  try {
    return parseConsent(window.localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY), now);
  } catch {
    return null;
  }
}

/** Enregistre le choix du visiteur et prévient le reste du site. */
export function saveConsent(choices: CookieChoices, now: number = Date.now()): CookieConsent {
  const consent: CookieConsent = {
    version: COOKIE_CONSENT_VERSION,
    decidedAt: now,
    analytics: choices.analytics,
    marketing: choices.marketing,
  };
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(COOKIE_CONSENT_STORAGE_KEY, JSON.stringify(consent));
    } catch {
      // Stockage indisponible (mode privé, quota) : le choix vaut pour cette visite.
    }
    window.dispatchEvent(new CustomEvent<CookieConsent>(COOKIE_CONSENT_CHANGED_EVENT, { detail: consent }));
  }
  return consent;
}

/** Vrai seulement si le visiteur a accepté cette catégorie. */
export function hasConsent(category: OptionalCookieCategory): boolean {
  return readConsent()?.[category] === true;
}

/** Rouvre le panneau de réglages des cookies. */
export function openCookieSettings(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(OPEN_COOKIE_SETTINGS_EVENT));
}

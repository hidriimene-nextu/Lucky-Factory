/**
 * Gardes des API de personnalisation.
 *
 * - `requireUser` : réservé aux comptes connectés (ex. enregistrer une création).
 * - `allowGuestOnce` : ouvert aux visiteurs pour un essai gratuit limité (par
 *   adresse IP, sur 24 h), illimité-mais-plafonné pour les comptes connectés.
 *   Le quota n'est consommé qu'en cas de succès (`commit()`), pour qu'une
 *   erreur technique ne coûte pas son essai au visiteur.
 */
import { countAttempts, recordAttempt } from "@lf/db/rate-limit";
import { clientIp, getSessionUserId } from "./auth";

/** Réservé aux comptes connectés. */
export async function requireUser(
  req: Request,
  quota?: { kind: string; perHour: number },
): Promise<{ userId: string } | { response: Response }> {
  const userId = await getSessionUserId(req);
  if (!userId) {
    return {
      response: Response.json(
        { error: "Please sign in to save your bag.", code: "sign_in_required" },
        { status: 401 },
      ),
    };
  }
  if (quota) {
    if ((await countAttempts(quota.kind, userId, 60)) >= quota.perHour) {
      return { response: hourlyLimit() };
    }
    await recordAttempt(quota.kind, userId);
  }
  return { userId };
}

function hourlyLimit(): Response {
  return Response.json(
    { error: "You've reached the hourly limit for this step. Please try again a little later." },
    { status: 429, headers: { "Retry-After": "3600" } },
  );
}

export interface GuestQuota {
  /** Clé de quota des comptes connectés (plafond horaire, anti-abus). */
  userKind: string;
  userPerHour: number;
  /** Clé de quota des visiteurs (par adresse IP, sur 24 h). */
  guestKind: string;
  guestPerDay: number;
  /** Message affiché au visiteur qui a épuisé son essai gratuit. */
  guestMessage: string;
}

/**
 * Ouvert aux visiteurs dans la limite de leur essai gratuit. Renvoie
 * l'identifiant du compte (ou `null` pour un visiteur) et `commit()` à appeler
 * une fois l'opération réussie.
 */
export async function allowGuestOnce(
  req: Request,
  quota: GuestQuota,
): Promise<{ userId: string | null; commit: () => Promise<void> } | { response: Response }> {
  const userId = await getSessionUserId(req);
  if (userId) {
    if ((await countAttempts(quota.userKind, userId, 60)) >= quota.userPerHour) {
      return { response: hourlyLimit() };
    }
    return { userId, commit: () => recordAttempt(quota.userKind, userId) };
  }
  const ip = clientIp(req);
  if ((await countAttempts(quota.guestKind, ip, 24 * 60)) >= quota.guestPerDay) {
    return {
      response: Response.json(
        { error: quota.guestMessage, code: "guest_limit" },
        { status: 429, headers: { "Retry-After": "86400" } },
      ),
    };
  }
  return { userId: null, commit: () => recordAttempt(quota.guestKind, ip) };
}

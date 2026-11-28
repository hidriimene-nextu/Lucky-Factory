/**
 * Garde des API de personnalisation : réservées aux comptes connectés, avec
 * un plafond horaire par compte pour les appels d'IA payants.
 */
import { countAttempts, recordAttempt } from "@lf/db/rate-limit";
import { getSessionUserId } from "./auth";

/** Résultat : l'identifiant du compte, ou la réponse d'erreur à renvoyer. */
export async function requireUser(
  req: Request,
  quota?: { kind: string; perHour: number },
): Promise<{ userId: string } | { response: Response }> {
  const userId = await getSessionUserId(req);
  if (!userId) {
    return {
      response: Response.json({ error: "Please sign in to create your bag." }, { status: 401 }),
    };
  }
  if (quota) {
    if ((await countAttempts(quota.kind, userId, 60)) >= quota.perHour) {
      return {
        response: Response.json(
          { error: "You've reached the hourly limit for this step. Please try again a little later." },
          { status: 429, headers: { "Retry-After": "3600" } },
        ),
      };
    }
    await recordAttempt(quota.kind, userId);
  }
  return { userId };
}

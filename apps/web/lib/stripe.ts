/**
 * Client Stripe partagé côté serveur.
 *
 * Renvoie `null` lorsque `STRIPE_SECRET_KEY` est absente ou vide : le paiement
 * est alors simulé par l'API de commande.
 */
import Stripe from "stripe";

/** Client mis en cache, associé à la clé qui a servi à le créer. */
let cached: { key: string; client: Stripe } | null = null;

/** Renvoie le client Stripe (mis en cache par clé) ou `null` sans clé configurée. */
export function getStripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY?.trim();
  if (!key) return null;
  if (cached && cached.key === key) return cached.client;
  const client = new Stripe(key);
  cached = { key, client };
  return client;
}

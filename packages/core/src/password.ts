/**
 * Hachage et vérification des mots de passe, avec `node:crypto` (scrypt) —
 * aucune dépendance externe, cohérent avec le reste du projet (SQL brut, Zod,
 * pas d'ORM).
 *
 * Format stocké : "<sel hex>:<hash hex>", le sel étant généré aléatoirement
 * à chaque hachage (16 octets) et le hash dérivé sur 64 octets.
 */
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const SALT_BYTES = 16;
const KEY_LENGTH = 64;

/** Hache un mot de passe en clair ; retourne la chaîne "sel:hash" à stocker. */
export function hashPassword(password: string): string {
  const salt = randomBytes(SALT_BYTES);
  const derived = scryptSync(password, salt, KEY_LENGTH);
  return `${salt.toString("hex")}:${derived.toString("hex")}`;
}

/**
 * Vérifie qu'un mot de passe en clair correspond au hash stocké.
 * Comparaison en temps constant pour limiter les attaques par timing.
 */
export function verifyPassword(password: string, stored: string): boolean {
  const [saltHex, hashHex] = stored.split(":");
  if (!saltHex || !hashHex) return false;
  const salt = Buffer.from(saltHex, "hex");
  const expected = Buffer.from(hashHex, "hex");
  const actual = scryptSync(password, salt, expected.length);
  if (actual.length !== expected.length) return false;
  return timingSafeEqual(actual, expected);
}

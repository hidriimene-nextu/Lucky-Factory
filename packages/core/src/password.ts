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

/** Longueurs acceptées pour un mot de passe (le maximum évite un coût scrypt abusif). */
export const PASSWORD_MIN = 10;
export const PASSWORD_MAX = 128;

/** Mots de passe trop courants, refusés même s'ils respectent les règles. */
const COMMON = new Set([
  "password123", "password1234", "1234567890", "12345678910", "qwertyuiop", "azertyuiop",
  "iloveyou123", "motdepasse1", "motdepasse123", "luckyfactory", "luckyfactory1", "welcome123",
  "admin12345", "letmein123", "football123", "sunshine123", "princess123", "0123456789",
]);

/**
 * Raison pour laquelle un mot de passe est refusé (message en anglais, affiché
 * tel quel), ou `null` s'il est acceptable : 10 à 128 caractères, au moins une
 * lettre et un chiffre, pas trop courant, différent de l'e-mail.
 */
export function passwordProblem(password: string, email?: string): string | null {
  if (password.length < PASSWORD_MIN) return `Your password must be at least ${PASSWORD_MIN} characters.`;
  if (password.length > PASSWORD_MAX) return `Your password must be at most ${PASSWORD_MAX} characters.`;
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    return "Your password must contain at least one letter and one number.";
  }
  const lower = password.toLowerCase();
  if (COMMON.has(lower)) return "This password is too common. Please choose another one.";
  const local = email?.split("@")[0]?.toLowerCase();
  if (email && (lower === email.toLowerCase() || (local && local.length >= 4 && lower.includes(local)))) {
    return "Your password must not contain your e-mail address.";
  }
  return null;
}

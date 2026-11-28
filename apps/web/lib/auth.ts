/**
 * Authentification des comptes clients.
 *
 * Jeton de session signé (HMAC-SHA256) stocké dans un cookie HttpOnly, sur le
 * même principe que `lib/admin-auth.ts` mais pour un compte client identifié
 * (le jeton porte l'identifiant du compte, pas seulement une expiration).
 * N'utilise que Web Crypto : fonctionne aussi bien sous Node que sur l'edge.
 */
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getSessionVersion, getUserById } from "@lf/db/users";
import type { User } from "@lf/core/schemas";

/** Nom du cookie de session client. */
export const SESSION_COOKIE = "lf_session";

/** Durée de vie par défaut d'une session : 30 jours (en secondes). */
export const SESSION_TTL = 60 * 60 * 24 * 30;

const encoder = new TextEncoder();

function toBase64Url(bytes: Uint8Array): string {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(input: string): Uint8Array | null {
  if (!/^[A-Za-z0-9_-]*$/.test(input)) return null;
  try {
    const b64 = input.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (input.length % 4)) % 4);
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  } catch {
    return null;
  }
}

function timingSafeEqualBytes(a: Uint8Array, b: Uint8Array): boolean {
  const len = Math.max(a.length, b.length);
  let diff = a.length ^ b.length;
  for (let i = 0; i < len; i++) diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  return diff === 0;
}

async function sign(data: string, secret: string): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(data)));
}

/** Longueur minimale du secret de session en production. */
const MIN_PROD_SECRET = 32;

/**
 * Clé de signature des sessions : `SESSION_SECRET`. En production elle est
 * obligatoire et doit faire au moins 32 caractères (sinon les comptes sont
 * désactivés plutôt que protégés par un secret faible). En développement,
 * `ADMIN_PASSWORD` sert de repli.
 */
export function sessionSecret(): string | undefined {
  const secret = process.env.SESSION_SECRET;
  if (process.env.NODE_ENV === "production") {
    if (!secret || secret.length < MIN_PROD_SECRET) {
      console.error(
        `[auth] SESSION_SECRET is missing or shorter than ${MIN_PROD_SECRET} characters: customer accounts are disabled.`,
      );
      return undefined;
    }
    return secret;
  }
  return secret || process.env.ADMIN_PASSWORD || undefined;
}

/** Crée un jeton de session `payload.signature` pour ce compte, valable `ttl` secondes. */
export async function createSessionToken(
  userId: string,
  secret: string,
  ttl: number = SESSION_TTL,
  version: number = 0,
): Promise<string> {
  const exp = Math.floor(Date.now() / 1000) + ttl;
  const payload = toBase64Url(encoder.encode(JSON.stringify({ userId, exp, v: version })));
  const signature = toBase64Url(await sign(payload, secret));
  return `${payload}.${signature}`;
}

/** Contenu d'un jeton valide (signature et expiration vérifiées). */
interface SessionPayload {
  userId: string;
  /** Version de session du compte au moment de la connexion. */
  v: number;
}

/** Vérifie la signature (en temps constant) et l'expiration ; renvoie le contenu du jeton. */
async function verifySessionPayload(token: string | undefined | null, secret: string): Promise<SessionPayload | null> {
  if (!token || !secret) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, signature] = parts as [string, string];
  const given = fromBase64Url(signature);
  if (!given) return null;
  const expected = await sign(payload, secret);
  if (!timingSafeEqualBytes(given, expected) || toBase64Url(given) !== signature) return null;
  const raw = fromBase64Url(payload);
  if (!raw) return null;
  try {
    const { userId, exp, v } = JSON.parse(new TextDecoder().decode(raw)) as { userId?: unknown; exp?: unknown; v?: unknown };
    if (typeof userId !== "string" || typeof exp !== "number" || exp <= Date.now() / 1000) return null;
    return { userId, v: typeof v === "number" ? v : 0 };
  } catch {
    return null;
  }
}

/** Vérifie la signature (en temps constant) puis l'expiration du jeton ; renvoie l'identifiant du compte. */
export async function verifySessionToken(token: string | undefined | null, secret: string): Promise<string | null> {
  return (await verifySessionPayload(token, secret))?.userId ?? null;
}

/**
 * Jeton valide ET toujours d'actualité : le compte existe encore et sa version
 * de session n'a pas changé (un changement de mot de passe ou « se déconnecter
 * partout » invalide les anciens jetons).
 */
async function resolveSession(token: string | undefined, secret: string): Promise<string | null> {
  const payload = await verifySessionPayload(token, secret);
  if (!payload) return null;
  const current = await getSessionVersion(payload.userId).catch(() => null);
  if (current === null || current !== payload.v) return null;
  return payload.userId;
}

/** Options du cookie de session (HttpOnly, Secure en production, SameSite=Lax). */
export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    secure: process.env.NODE_ENV === "production",
  };
}

/** Pose le cookie de session d'un compte sur une réponse. */
export async function setSessionCookie(
  res: { cookies: { set: (name: string, value: string, opts: object) => unknown } },
  userId: string,
  secret: string,
  version: number,
): Promise<void> {
  res.cookies.set(SESSION_COOKIE, await createSessionToken(userId, secret, SESSION_TTL, version), {
    ...sessionCookieOptions(),
    maxAge: SESSION_TTL,
  });
}

/** Adresse IP du client (en-têtes posés par l'hébergeur, ex. Vercel). */
export function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  return (fwd?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown").slice(0, 64);
}

// Lit la valeur d'un cookie dans l'en-tête `cookie` d'une Request.
function readCookieHeader(header: string | null, name: string): string | undefined {
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    if (part.slice(0, idx).trim() === name) {
      const value = part.slice(idx + 1).trim();
      try {
        return decodeURIComponent(value);
      } catch {
        return value;
      }
    }
  }
  return undefined;
}

/** Identifiant du compte connecté (API Route Handlers), ou `null`. */
export async function getSessionUserId(req: Request): Promise<string | null> {
  const secret = sessionSecret();
  if (!secret) return null;
  return resolveSession(readCookieHeader(req.headers.get("cookie"), SESSION_COOKIE), secret);
}

/** Identifiant du compte connecté (Server Components), lu via `next/headers`, ou `null`. */
export async function getSessionUserIdFromCookies(): Promise<string | null> {
  const secret = sessionSecret();
  if (!secret) return null;
  // `cookies()` throws outside an actual request scope (e.g. a component rendered
  // directly in a unit test, with no mock) — treat that the same as "no cookie".
  let jar;
  try {
    jar = await cookies();
  } catch {
    return null;
  }
  return resolveSession(jar.get(SESSION_COOKIE)?.value, secret);
}

/** Compte connecté (Server Components), ou `null` si absent/invalide/supprimé. */
export async function getCurrentUser(): Promise<User | null> {
  const userId = await getSessionUserIdFromCookies();
  if (!userId) return null;
  return getUserById(userId);
}

/**
 * Compte connecté, ou redirection vers la connexion (pages réservées aux
 * comptes). À utiliser dans chaque page protégée : Next.js rend une page et
 * son layout en parallèle, la vérification du layout ne suffit donc pas.
 */
export async function requireCurrentUser(next = "/profil"): Promise<User> {
  const user = await getCurrentUser();
  if (!user) redirect(`/connexion?next=${encodeURIComponent(next)}`);
  return user;
}

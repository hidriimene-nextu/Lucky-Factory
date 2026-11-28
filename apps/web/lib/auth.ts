/**
 * Authentification des comptes clients.
 *
 * Jeton de session signé (HMAC-SHA256) stocké dans un cookie HttpOnly, sur le
 * même principe que `lib/admin-auth.ts` mais pour un compte client identifié
 * (le jeton porte l'identifiant du compte, pas seulement une expiration).
 * N'utilise que Web Crypto : fonctionne aussi bien sous Node que sur l'edge.
 */
import { cookies } from "next/headers";
import { getUserById } from "@lf/db/users";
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

/** La clé de signature des sessions : `SESSION_SECRET`, ou `ADMIN_PASSWORD` à défaut (dev only). */
function sessionSecret(): string | undefined {
  return process.env.SESSION_SECRET || process.env.ADMIN_PASSWORD || undefined;
}

/** Crée un jeton de session `payload.signature` pour ce compte, valable `ttl` secondes. */
export async function createSessionToken(userId: string, secret: string, ttl: number = SESSION_TTL): Promise<string> {
  const exp = Math.floor(Date.now() / 1000) + ttl;
  const payload = toBase64Url(encoder.encode(JSON.stringify({ userId, exp })));
  const signature = toBase64Url(await sign(payload, secret));
  return `${payload}.${signature}`;
}

/** Vérifie la signature (en temps constant) puis l'expiration du jeton ; renvoie l'identifiant du compte. */
export async function verifySessionToken(token: string | undefined | null, secret: string): Promise<string | null> {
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
    const { userId, exp } = JSON.parse(new TextDecoder().decode(raw)) as { userId?: unknown; exp?: unknown };
    if (typeof userId !== "string" || typeof exp !== "number" || exp <= Date.now() / 1000) return null;
    return userId;
  } catch {
    return null;
  }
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
  return verifySessionToken(readCookieHeader(req.headers.get("cookie"), SESSION_COOKIE), secret);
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
  return verifySessionToken(jar.get(SESSION_COOKIE)?.value, secret);
}

/** Compte connecté (Server Components), ou `null` si absent/invalide/supprimé. */
export async function getCurrentUser(): Promise<User | null> {
  const userId = await getSessionUserIdFromCookies();
  if (!userId) return null;
  return getUserById(userId);
}

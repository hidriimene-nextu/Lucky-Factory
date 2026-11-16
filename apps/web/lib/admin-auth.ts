/**
 * Authentification de l'espace d'administration.
 *
 * Jeton de session signé (HMAC-SHA256) stocké dans un cookie HttpOnly.
 * N'utilise que Web Crypto : fonctionne aussi bien sous Node que sur l'edge (proxy).
 */

/** Nom du cookie de session administrateur. */
export const ADMIN_COOKIE = "lf_admin";

/** Durée de vie par défaut d'une session : 8 heures (en secondes). */
export const ADMIN_SESSION_TTL = 28800;

const encoder = new TextEncoder();

// Encodage base64url sans remplissage.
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

// Comparaison en temps constant de deux tableaux d'octets.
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

/** Crée un jeton `payload.signature` valable `ttl` secondes. */
export async function createSessionToken(secret: string, ttl: number = ADMIN_SESSION_TTL): Promise<string> {
  const exp = Math.floor(Date.now() / 1000) + ttl;
  const payload = toBase64Url(encoder.encode(JSON.stringify({ exp })));
  const signature = toBase64Url(await sign(payload, secret));
  return `${payload}.${signature}`;
}

/** Vérifie la signature (en temps constant) puis l'expiration du jeton. */
export async function verifySessionToken(token: string | undefined | null, secret: string): Promise<boolean> {
  if (!token || !secret) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payload, signature] = parts as [string, string];
  const given = fromBase64Url(signature);
  if (!given) return false;
  const expected = await sign(payload, secret);
  // Comparer aussi la forme canonique pour rejeter les encodages non canoniques.
  if (!timingSafeEqualBytes(given, expected) || toBase64Url(given) !== signature) return false;
  const raw = fromBase64Url(payload);
  if (!raw) return false;
  try {
    const { exp } = JSON.parse(new TextDecoder().decode(raw)) as { exp?: unknown };
    return typeof exp === "number" && exp > Date.now() / 1000;
  } catch {
    return false;
  }
}

// Lit la valeur d'un cookie dans l'en-tête `cookie`.
function readCookie(header: string | null, name: string): string | undefined {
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

/** Vrai si la requête porte un cookie de session valide (faux si ADMIN_PASSWORD n'est pas défini). */
export async function isAdminRequest(req: Request): Promise<boolean> {
  const secret = process.env.ADMIN_PASSWORD;
  if (!secret) return false;
  return verifySessionToken(readCookie(req.headers.get("cookie"), ADMIN_COOKIE), secret);
}

/** Compare le mot de passe saisi à ADMIN_PASSWORD en temps constant (faux s'il n'est pas défini). */
export function checkPassword(input: string): boolean {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected || typeof input !== "string") return false;
  return timingSafeEqualBytes(encoder.encode(input), encoder.encode(expected));
}

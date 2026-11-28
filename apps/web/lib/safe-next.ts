/**
 * N'accepte qu'un chemin interne au site comme destination après connexion,
 * pour éviter les redirections ouvertes (`//evil.com`, `/\\evil.com`,
 * `javascript:`…). Sinon, renvoie `fallback`.
 */
export function safeNext(raw: string | null | undefined, fallback = "/profil"): string {
  if (!raw || raw.length > 512) return fallback;
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) return fallback;
  if (/[\u0000-\u001f\\]/.test(raw)) return fallback;
  return raw;
}

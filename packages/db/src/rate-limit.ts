/**
 * Limitation des tentatives sensibles, stockée en base (fonctionne en
 * serverless, où la mémoire n'est pas partagée entre instances).
 */
import { getDb, type Db } from "@lf/db/connection";

/** Nombre de tentatives de ce type pour cette clé sur les `windowMinutes` dernières minutes. */
export async function countAttempts(kind: string, key: string, windowMinutes: number, db?: Db): Promise<number> {
  const conn = db ?? (await getDb());
  const { rows } = await conn.query<{ n: number }>(
    `SELECT count(*)::int AS n FROM auth_attempts
      WHERE kind = $1 AND key = $2 AND created_at > now() - make_interval(mins => $3::int)`,
    [kind, key.toLowerCase(), windowMinutes],
  );
  return rows[0]?.n ?? 0;
}

/** Enregistre une tentative (et purge de temps en temps les entrées de plus de 2 jours). */
export async function recordAttempt(kind: string, key: string, db?: Db): Promise<void> {
  const conn = db ?? (await getDb());
  await conn.query("INSERT INTO auth_attempts (kind, key) VALUES ($1, $2)", [kind, key.toLowerCase()]);
  if (Math.random() < 0.05) {
    await conn.query("DELETE FROM auth_attempts WHERE created_at < now() - interval '2 days'");
  }
}

/** Efface les tentatives d'une clé (ex. échecs de connexion après une connexion réussie). */
export async function clearAttempts(kind: string, key: string, db?: Db): Promise<void> {
  const conn = db ?? (await getDb());
  await conn.query("DELETE FROM auth_attempts WHERE kind = $1 AND key = $2", [kind, key.toLowerCase()]);
}

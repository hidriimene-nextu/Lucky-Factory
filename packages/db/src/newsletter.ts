/** Inscriptions à la newsletter (module serveur uniquement). */
import { getDb, type Db } from "@lf/db/connection";

/**
 * Inscrit une adresse (idempotent). Si un compte existe avec cette adresse,
 * sa préférence newsletter est aussi activée. Renvoie `true` si l'adresse
 * était nouvelle.
 */
export async function subscribeToNewsletter(email: string, db?: Db): Promise<boolean> {
  const conn = db ?? (await getDb());
  const normalized = email.trim().toLowerCase();
  const { rows } = await conn.query<{ email: string }>(
    `INSERT INTO newsletter_subscribers (email) VALUES ($1)
     ON CONFLICT (email) DO NOTHING RETURNING email`,
    [normalized],
  );
  await conn.query("UPDATE users SET newsletter = true WHERE email = $1", [normalized]);
  return rows.length > 0;
}

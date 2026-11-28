/**
 * Ajoute la colonne `users.password_hash` (requise par le nouveau système de
 * connexion/profil client) sur la base Postgres réelle (ex: Supabase), sans
 * toucher aux comptes existants (NULL = pas de mot de passe, ancienne
 * commande invité historique — ces comptes ne peuvent pas se connecter tant
 * qu'ils n'ont pas créé un mot de passe).
 *
 * Idempotent : `IF NOT EXISTS` ne déclenche pas d'erreur si déjà appliqué.
 *
 * Usage : `npx tsx scripts/add-user-password-column.ts`
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

/** Détection TLS, dupliquée depuis packages/db/src/connection.ts (script autonome). */
function needsSsl(url: string): boolean {
  try {
    const parsed = new URL(url);
    if (parsed.searchParams.get("sslmode") === "require") return true;
    if (parsed.hostname.toLowerCase().endsWith(".supabase.com")) return true;
    return false;
  } catch {
    if (/sslmode=require/i.test(url)) return true;
    const hostMatch = /@([^/@:?]+)/.exec(url);
    if (hostMatch && hostMatch[1]!.toLowerCase().endsWith(".supabase.com")) return true;
    return false;
  }
}

/** Charge `.env.local` (puis `.env` en repli) dans `process.env`, comme Next.js. */
function loadEnvFile(root: string): void {
  for (const name of [".env.local", ".env"]) {
    const p = path.join(root, name);
    if (fs.existsSync(p)) {
      process.loadEnvFile(p);
      return;
    }
  }
}

async function main(): Promise<void> {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  loadEnvFile(root);

  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL est absente de l'environnement. Renseignez-la dans .env.local avant de lancer ce script.",
    );
  }

  const pool = new pg.Pool({
    connectionString: url,
    ...(needsSsl(url) ? { ssl: { rejectUnauthorized: false } } : {}),
  });

  try {
    await pool.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash text");
    console.log("users.password_hash : colonne présente.");
  } finally {
    await pool.end();
  }
}

main().catch((err: unknown) => {
  console.error(`Échec de la migration : ${err instanceof Error ? err.message : String(err)}`);
  process.exitCode = 1;
});

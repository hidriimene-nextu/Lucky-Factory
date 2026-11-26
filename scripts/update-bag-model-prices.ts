/**
 * Aligne le prix de base des 4 `bag_models` sur 250 € (25000 centimes) sur la
 * base Postgres réelle (ex: Supabase), suite à la décision de ne plus faire
 * varier le prix de base selon la forme choisie dans "Create your bag" (il
 * n'y a d'ailleurs plus de choix de forme) : seuls les détails ajoutés
 * (DETAIL_PRICES, packages/core/src/pricing.ts) restent en supplément.
 *
 * Ne touche à aucune autre colonne ni à la table `products` : seul
 * `bag_models.base_price` est modifié, pour les 4 lignes existantes.
 *
 * Usage : `npx tsx scripts/update-bag-model-prices.ts`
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

const NEW_BASE_PRICE_CENTS = 25000; // 250,00 €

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
    const { rows } = await pool.query<{ slug: string; base_price: number }>(
      "UPDATE bag_models SET base_price = $1 RETURNING slug, base_price",
      [NEW_BASE_PRICE_CENTS],
    );
    if (rows.length === 0) {
      console.warn("Aucun bag_model trouvé (rien à mettre à jour).");
    } else {
      for (const row of rows) console.log(`${row.slug} -> ${row.base_price}`);
    }
  } finally {
    await pool.end();
  }
}

main().catch((err: unknown) => {
  console.error(`Échec de la mise à jour : ${err instanceof Error ? err.message : String(err)}`);
  process.exitCode = 1;
});

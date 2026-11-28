/**
 * Migration de la base de données Lucky Factory (Postgres réel, ex: Supabase).
 *
 * - Lit `DATABASE_URL` dans l'environnement (erreur claire si absente).
 * - Si la table `bag_models` n'existe pas encore, applique `db/schema.sql`.
 * - Si l'option `--seed` est passée en ligne de commande, applique aussi
 *   `db/seed.sql` (jamais sans ce flag : on ne peuple jamais une base de
 *   production avec les données de démo par accident).
 *
 * Usage : `npx tsx scripts/migrate-db.ts [--seed]`
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import pg from "pg";
import { ACCOUNT_SQL } from "../packages/db/src/account-schema";

/** Détection TLS, dupliquée depuis packages/db/src/connection.ts (pas d'import
 * cross-package ici pour garder ce script autonome et facile à lancer). */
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

/** Lit un fichier SQL du dossier `db/` à la racine du dépôt. */
function readSqlFile(root: string, name: string): string {
  return fs.readFileSync(path.join(root, "db", name), "utf8");
}

/**
 * Charge `.env.local` (puis `.env` en repli) dans `process.env`, comme le
 * fait Next.js pour `next dev`/`next build`. Ce script est lancé en dehors de
 * Next.js (`tsx scripts/migrate-db.ts`), donc rien ne le fait pour lui sans
 * cet appel explicite. Les variables déjà présentes dans l'environnement
 * (ex: exportées dans le shell, ou injectées par la plateforme d'hébergement
 * en production) ne sont jamais écrasées.
 */
function loadEnvFile(root: string): void {
  for (const name of [".env.local", ".env"]) {
    const p = path.join(root, name);
    if (fs.existsSync(p)) {
      process.loadEnvFile(p);
      return;
    }
  }
}

/** Exécution en ligne de commande. */
async function main(): Promise<void> {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  loadEnvFile(root);

  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL est absente de l'environnement. Renseignez-la dans .env.local à la racine du projet (voir .env.example) avant de lancer la migration.",
    );
  }

  const seed = process.argv.includes("--seed");

  const pool = new pg.Pool({
    connectionString: url,
    ...(needsSsl(url) ? { ssl: { rejectUnauthorized: false } } : {}),
  });

  try {
    const { rows } = await pool.query<{ to_regclass: string | null }>(
      "SELECT to_regclass('public.bag_models')::text AS to_regclass",
    );
    const alreadyInitialized = Boolean(rows[0]?.to_regclass);

    if (alreadyInitialized) {
      console.log("Schema already exists, skipping.");
    } else {
      console.log("Creating schema...");
      await pool.query(readSqlFile(root, "schema.sql"));
      console.log("Schema created.");
    }

    // Espace client (favoris, adresses, préférences) : additif et idempotent.
    await pool.query(ACCOUNT_SQL);
    console.log("Account tables up to date.");

    if (seed) {
      console.log("Seeding demo data...");
      await pool.query(readSqlFile(root, "seed.sql"));
      console.log("Demo data seeded.");
    } else {
      console.log("Seed skipped (pass --seed to load demo data).");
    }
  } finally {
    await pool.end();
  }
}

// Garde d'exécution : ne lance `main()` que si ce fichier est exécuté
// directement (`tsx scripts/migrate-db.ts`), jamais s'il est importé par un
// autre module (ex: un futur test) — évite toute tentative de connexion
// réseau involontaire au simple chargement du fichier.
const isDirectRun = (() => {
  const invoked = process.argv[1];
  if (!invoked) return false;
  return import.meta.url === pathToFileURL(path.resolve(invoked)).href;
})();

if (isDirectRun) {
  main().catch((err: unknown) => {
    console.error(`Échec de la migration : ${err instanceof Error ? err.message : String(err)}`);
    process.exitCode = 1;
  });
}

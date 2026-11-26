/**
 * Met à jour les `image_keys` de cinq produits précis (Lucky Denim Rock,
 * Lucky Denim Indigo, Lucky Hobo Camel, Lucky Baguette Tweed et Lucky
 * Baguette Butterfly) sur la base Postgres réelle (ex: Supabase), pour
 * qu'ils utilisent le vrai reportage photo désormais présent dans
 * `apps/web/public/photos/` et référencé dans `manifest.json`, au lieu des
 * visuels de substitution partagés avec d'autres produits.
 *
 * Ne touche à aucune autre ligne de la table `products` : les autres
 * fiches produit gardent leurs visuels actuels, inchangés.
 *
 * Usage : `npx tsx scripts/update-product-images.ts`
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

const UPDATES: Array<{ slug: string; imageKeys: string[] }> = [
  {
    slug: "lucky-denim-rock",
    imageKeys: [
      "lucky-denim-rock-1",
      "lucky-denim-rock-2",
      "lucky-denim-rock-3",
      "lucky-denim-rock-4",
    ],
  },
  {
    slug: "lucky-denim-indigo",
    imageKeys: [
      "lucky-denim-indigo-1",
      "lucky-denim-indigo-2",
      "lucky-denim-indigo-3",
      "lucky-denim-indigo-4",
      "lucky-denim-indigo-5",
    ],
  },
  {
    slug: "lucky-hobo-camel",
    imageKeys: [
      "lucky-hobo-camel-1",
      "lucky-hobo-camel-2",
      "lucky-hobo-camel-3",
      "lucky-hobo-camel-4",
      "lucky-hobo-camel-5",
    ],
  },
  {
    slug: "lucky-baguette-tweed",
    imageKeys: [
      "lucky-baguette-tweed-1",
      "lucky-baguette-tweed-2",
      "lucky-baguette-tweed-3",
      "lucky-baguette-tweed-4",
      "lucky-baguette-tweed-5",
      "lucky-baguette-tweed-6",
    ],
  },
  {
    slug: "lucky-baguette-papillons",
    imageKeys: [
      "lucky-baguette-papillons-1",
      "lucky-baguette-papillons-2",
      "lucky-baguette-papillons-3",
      "lucky-baguette-papillons-4",
      "lucky-baguette-papillons-5",
    ],
  },
];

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
    for (const { slug, imageKeys } of UPDATES) {
      const { rows } = await pool.query<{ slug: string; image_keys: string[] }>(
        "UPDATE products SET image_keys = $1 WHERE slug = $2 RETURNING slug, image_keys",
        [imageKeys, slug],
      );
      if (rows.length === 0) {
        console.warn(`Aucun produit trouvé avec le slug "${slug}" (rien à mettre à jour).`);
      } else {
        console.log(`${rows[0]!.slug} -> ${JSON.stringify(rows[0]!.image_keys)}`);
      }
    }
  } finally {
    await pool.end();
  }
}

main().catch((err: unknown) => {
  console.error(`Échec de la mise à jour : ${err instanceof Error ? err.message : String(err)}`);
  process.exitCode = 1;
});

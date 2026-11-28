/**
 * Renomme les 5 produits actuellement visibles sur la boutique (ceux qui ont
 * un vrai reportage photo complet) avec des noms "normaux" et fixe leur prix
 * individuel à 250, 265 ou 280 $ (25000 / 26500 / 28000 centimes), sur la
 * base Postgres réelle (ex: Supabase).
 *
 * Ne touche à aucune autre colonne (description, story, badges, stock...) ni
 * aux 7 autres produits seedés mais non encore montrés (pas de photoshoot
 * complet) : seuls `products.name` et `products.price` sont modifiés, pour
 * les 5 lignes identifiées par leur `slug`.
 *
 * Usage : `npx tsx scripts/rename-and-reprice-products.ts`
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

const UPDATES: ReadonlyArray<{ slug: string; name: string; price: number }> = [
  { slug: "lucky-denim-indigo", name: "Indigo Denim Crossbody Bag", price: 25000 },
  { slug: "lucky-denim-rock", name: "Black Faux Leather Crossbody Bag", price: 26500 },
  { slug: "lucky-baguette-papillons", name: "Butterfly Print Baguette Bag", price: 26500 },
  { slug: "lucky-baguette-tweed", name: "Pink Tweed Baguette Bag", price: 28000 },
  { slug: "lucky-hobo-camel", name: "Camel Suede Fringe Hobo Bag", price: 28000 },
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
    for (const { slug, name, price } of UPDATES) {
      const { rows } = await pool.query<{ slug: string; name: string; price: number }>(
        "UPDATE products SET name = $2, price = $3 WHERE slug = $1 RETURNING slug, name, price",
        [slug, name, price],
      );
      if (rows.length === 0) {
        console.warn(`Aucun produit trouvé pour le slug "${slug}" (rien à mettre à jour).`);
      } else {
        for (const row of rows) console.log(`${row.slug} -> "${row.name}" (${row.price})`);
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

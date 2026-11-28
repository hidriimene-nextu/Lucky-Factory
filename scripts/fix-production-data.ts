/**
 * Applique sur la vraie base (Supabase/Postgres) tout ce que `db/seed.sql`
 * contient déjà pour une base FRAÎCHE, mais qu'une base déjà peuplée ne
 * reçoit jamais (seed.sql ne fait que des INSERT, donc le relancer sur une
 * base existante échoue sur les clés déjà présentes — voir migrate-db.ts).
 *
 * 100% idempotent (uniquement des UPDATE / ADD COLUMN IF NOT EXISTS) :
 * on peut le relancer sans risque.
 *
 * Regroupe :
 *   1. `users.password_hash` (nécessaire pour que login/signup fonctionnent).
 *   2. Renommage + reprix des 5 sacs visibles en boutique (250/265/280 $).
 *   3. Suppression des badges "upcycle" / "edition-limitee" sur TOUS les
 *      produits (le badge "nouveaute" est conservé).
 *   4. Américanisation des 5 histoires/origines de tissus concernées par le
 *      changement de marque (Bordeaux/France -> Boston/USA).
 *
 * Usage : `npx tsx scripts/fix-production-data.ts`
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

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

function loadEnvFile(root: string): void {
  for (const name of [".env.local", ".env"]) {
    const p = path.join(root, name);
    if (fs.existsSync(p)) {
      process.loadEnvFile(p);
      return;
    }
  }
}

const PRODUCT_UPDATES: Array<{ slug: string; name: string; price: number }> = [
  { slug: "lucky-denim-indigo", name: "Indigo Denim Crossbody Bag", price: 25000 },
  { slug: "lucky-baguette-tweed", name: "Pink Tweed Baguette Bag", price: 28000 },
  { slug: "lucky-hobo-camel", name: "Camel Suede Fringe Hobo Bag", price: 28000 },
  { slug: "lucky-denim-rock", name: "Black Faux Leather Crossbody Bag", price: 26500 },
  { slug: "lucky-baguette-papillons", name: "Butterfly Print Baguette Bag", price: 26500 },
];

const FABRIC_UPDATES: Array<{ id: string; story: string; origin: string }> = [
  {
    id: "c0000000-0000-4000-8000-000000000001",
    story: "A pair of 501s worn to the thread by a student in Jamaica Plain, the knees softly faded by the years.",
    origin: "Goodwill donation drive, Boston",
  },
  {
    id: "c0000000-0000-4000-8000-000000000004",
    story: "A tailored boucle tweed jacket from the 1990s, inherited from a grandmother in Beacon Hill.",
    origin: "Donated by a customer",
  },
  {
    id: "c0000000-0000-4000-8000-000000000005",
    story: "A fringed 1970s suede jacket, found at the bottom of a trunk at a Somerville flea market.",
    origin: "Somerville flea market",
  },
  {
    id: "c0000000-0000-4000-8000-000000000008",
    story: "A faux leather biker jacket that thrummed through every gig at a Boston rock club.",
    origin: "Vintage store, Allston",
  },
  {
    id: "c0000000-0000-4000-8000-000000000009",
    story: "A large butterfly-print scarf, brought back from a trip to Provincetown in 2003.",
    origin: "Flea market in Cambridge",
  },
];

async function main(): Promise<void> {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  loadEnvFile(root);

  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL est absente de l'environnement (voir .env.local).");
  }

  const pool = new pg.Pool({
    connectionString: url,
    ...(needsSsl(url) ? { ssl: { rejectUnauthorized: false } } : {}),
  });

  try {
    console.log("1/4 — users.password_hash...");
    await pool.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash text");
    console.log("    OK.");

    console.log("2/4 — renommage et reprix des 5 sacs visibles...");
    for (const u of PRODUCT_UPDATES) {
      const { rows } = await pool.query<{ slug: string; name: string; price: number }>(
        "UPDATE products SET name = $2, price = $3 WHERE slug = $1 RETURNING slug, name, price",
        [u.slug, u.name, u.price],
      );
      if (rows.length === 0) {
        console.warn(`    ! aucun produit trouvé pour le slug "${u.slug}" (déjà renommé, ou slug différent ?)`);
      } else {
        console.log(`    ${rows[0]!.slug} -> "${rows[0]!.name}" / $${(rows[0]!.price / 100).toFixed(2)}`);
      }
    }

    console.log("3/4 — suppression des badges 'upcycle' / 'edition-limitee'...");
    const { rowCount } = await pool.query(
      "UPDATE products SET badges = array_remove(array_remove(badges, 'upcycle'), 'edition-limitee') WHERE badges && ARRAY['upcycle','edition-limitee']",
    );
    console.log(`    ${rowCount ?? 0} produit(s) mis à jour.`);

    console.log("4/4 — histoires/origines des tissus (Boston/USA)...");
    for (const f of FABRIC_UPDATES) {
      const { rowCount: n } = await pool.query("UPDATE fabrics SET story = $2, origin = $3 WHERE id = $1", [
        f.id,
        f.story,
        f.origin,
      ]);
      if (!n) console.warn(`    ! aucun tissu trouvé pour l'id "${f.id}"`);
    }
    console.log("    OK.");

    console.log("\nTerminé. Relire l'état actuel des 5 produits :");
    const { rows: check } = await pool.query(
      "SELECT slug, name, price, badges FROM products WHERE slug = ANY($1) ORDER BY slug",
      [PRODUCT_UPDATES.map((u) => u.slug)],
    );
    for (const r of check) console.log(`  - ${r.slug}: "${r.name}" / $${(r.price / 100).toFixed(2)} / badges=${JSON.stringify(r.badges)}`);
  } finally {
    await pool.end();
  }
}

main().catch((err: unknown) => {
  console.error(`Échec : ${err instanceof Error ? err.message : String(err)}`);
  process.exitCode = 1;
});

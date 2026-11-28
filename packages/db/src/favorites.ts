/**
 * Favoris d'un compte client (module serveur uniquement).
 *
 * Les favoris sont identifiés côté application par le `slug` du produit
 * (stable et lisible, c'est aussi la clé utilisée dans le localStorage des
 * visiteurs non connectés) ; en base ils référencent `products.id`.
 */
import { getDb, type Db } from "@lf/db/connection";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_RE.test(value);
}

async function resolveDb(db?: Db): Promise<Db> {
  return db ?? (await getDb());
}

/** Slugs des produits favoris du compte, du plus récent au plus ancien. */
export async function listFavoriteSlugs(userId: string, db?: Db): Promise<string[]> {
  if (!isUuid(userId)) return [];
  const conn = await resolveDb(db);
  const { rows } = await conn.query<{ slug: string }>(
    `SELECT p.slug FROM favorites f JOIN products p ON p.id = f.product_id
     WHERE f.user_id = $1::uuid ORDER BY f.created_at DESC`,
    [userId],
  );
  return rows.map((r) => r.slug);
}

/**
 * Ajoute des produits (par slug) aux favoris du compte. Les slugs inconnus et
 * les doublons sont ignorés. Renvoie la liste complète des favoris.
 */
export async function addFavorites(userId: string, slugs: string[], db?: Db): Promise<string[]> {
  if (!isUuid(userId)) return [];
  const conn = await resolveDb(db);
  const clean = [...new Set(slugs.filter((s) => typeof s === "string" && s.length > 0 && s.length <= 200))];
  for (const slug of clean) {
    await conn.query(
      `INSERT INTO favorites (user_id, product_id)
       SELECT $1::uuid, id FROM products WHERE slug = $2
       ON CONFLICT (user_id, product_id) DO NOTHING`,
      [userId, slug],
    );
  }
  return listFavoriteSlugs(userId, conn);
}

/** Retire un produit (par slug) des favoris du compte. Renvoie la liste à jour. */
export async function removeFavorite(userId: string, slug: string, db?: Db): Promise<string[]> {
  if (!isUuid(userId)) return [];
  const conn = await resolveDb(db);
  await conn.query(
    `DELETE FROM favorites WHERE user_id = $1::uuid
       AND product_id IN (SELECT id FROM products WHERE slug = $2)`,
    [userId, slug],
  );
  return listFavoriteSlugs(userId, conn);
}

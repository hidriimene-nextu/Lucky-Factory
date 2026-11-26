/**
 * Accès en lecture au catalogue Lucky Factory (module serveur uniquement) :
 * produits, modèles de sacs et tissus.
 *
 * Chaque fonction accepte en dernier argument une connexion {@link Db}
 * facultative ; à défaut, la connexion partagée {@link getDb} est utilisée.
 * Toutes les requêtes sont paramétrées ($1, $2...) et chaque ligne est
 * convertie en camelCase puis validée par le schéma zod correspondant.
 */
import { getDb, type Db } from "@lf/db/connection";
import {
  BagModelSchema,
  FabricSchema,
  ProductSchema,
  type Badge,
  type BagModel,
  type Fabric,
  type Material,
  type Product,
} from "@lf/core/schemas";

/**
 * Slugs des produits dont la boutique a pris un reportage photo complet et
 * vérifié (packshot, porté, détail intérieur), par opposition aux visuels
 * de stock génériques encore utilisés pour les autres pièces du catalogue.
 * Tant qu'une pièce n'a pas son propre reportage, elle reste masquée de
 * {@link listProducts} et {@link getProductBySlug} plutôt que d'afficher
 * des photos qui ne représentent pas vraiment l'article vendu.
 */
const PRODUCTS_WITH_COMPLETE_PHOTOS: ReadonlySet<string> = new Set([
  "lucky-denim-rock",
  "lucky-denim-indigo",
  "lucky-hobo-camel",
  "lucky-baguette-tweed",
  "lucky-baguette-papillons",
]);

/** Filtres facultatifs de {@link listProducts}. */
export interface ProductFilters {
  /** Ne garder que les produits de cette matière. */
  material?: Material;
  /** Ne garder que les produits portant ce badge. */
  badge?: Badge;
  /** Si vrai, exclut les produits dont le stock est nul. */
  inStock?: boolean;
}

/** Ligne brute de la table `products`. */
interface ProductRow {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  story: string | null;
  price: number | string;
  material: string;
  fabric_id: string;
  bag_model_id: string;
  stock: number | string;
  is_unique: boolean;
  badges: string[];
  image_keys: string[];
  created_at: Date | string;
}

/** Ligne brute de la table `bag_models`. */
interface BagModelRow {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  base_price: number | string;
  width_cm: number | string | null;
  height_cm: number | string | null;
  depth_cm: number | string | null;
  min_fabric_cm2: number | string;
  handle_options: string[];
  image_key: string | null;
}

/** Ligne brute de la table `fabrics`. */
interface FabricRow {
  id: string;
  slug: string;
  name: string;
  material: string;
  tier: string;
  color: string | null;
  story: string | null;
  origin: string | null;
}

const PRODUCT_COLUMNS =
  "id, slug, name, description, story, price, material, fabric_id, bag_model_id, stock, is_unique, badges, image_keys, created_at";
const BAG_MODEL_COLUMNS =
  "id, slug, name, description, base_price, width_cm, height_cm, depth_cm, min_fabric_cm2, handle_options, image_key";
const FABRIC_COLUMNS = "id, slug, name, material, tier, color, story, origin";

/** Convertit une valeur numérique (éventuellement renvoyée en texte par le pilote) en nombre. */
function toNumber(value: number | string | null): number {
  return value === null ? Number.NaN : Number(value);
}

/** Transforme une ligne `products` en {@link Product} validé. */
function mapProduct(row: ProductRow): Product {
  return ProductSchema.parse({
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description ?? "",
    story: row.story ?? "",
    price: toNumber(row.price),
    material: row.material,
    fabricId: row.fabric_id,
    bagModelId: row.bag_model_id,
    stock: toNumber(row.stock),
    isUnique: row.is_unique,
    badges: row.badges,
    imageKeys: row.image_keys,
    createdAt: row.created_at,
  });
}

/** Transforme une ligne `bag_models` en {@link BagModel} validé. */
function mapBagModel(row: BagModelRow): BagModel {
  return BagModelSchema.parse({
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description ?? "",
    basePrice: toNumber(row.base_price),
    sizeCm: {
      w: toNumber(row.width_cm),
      h: toNumber(row.height_cm),
      d: toNumber(row.depth_cm),
    },
    minFabricCm2: toNumber(row.min_fabric_cm2),
    handleOptions: row.handle_options,
    imageKey: row.image_key ?? "",
  });
}

/** Transforme une ligne `fabrics` en {@link Fabric} validé. */
function mapFabric(row: FabricRow): Fabric {
  return FabricSchema.parse({
    id: row.id,
    slug: row.slug,
    name: row.name,
    material: row.material,
    tier: row.tier,
    color: row.color ?? "",
    story: row.story ?? "",
    origin: row.origin,
  });
}

/**
 * Liste les produits du catalogue, du plus récent au plus ancien (puis par nom).
 * @param filters filtres facultatifs (matière, badge, disponibilité)
 * @param db connexion à utiliser (connexion partagée par défaut)
 */
export async function listProducts(filters: ProductFilters = {}, db?: Db): Promise<Product[]> {
  const conn = db ?? (await getDb());
  const where: string[] = [];
  const params: unknown[] = [];
  if (filters.material) {
    params.push(filters.material);
    where.push(`material = $${params.length}`);
  }
  if (filters.badge) {
    params.push(filters.badge);
    where.push(`$${params.length} = ANY(badges)`);
  }
  if (filters.inStock) where.push("stock > 0");
  const sql =
    `SELECT ${PRODUCT_COLUMNS} FROM products` +
    (where.length ? ` WHERE ${where.join(" AND ")}` : "") +
    " ORDER BY created_at DESC, name ASC";
  const { rows } = await conn.query<ProductRow>(sql, params);
  return rows.map(mapProduct).filter((p) => PRODUCTS_WITH_COMPLETE_PHOTOS.has(p.slug));
}

/**
 * Renvoie le produit correspondant au slug, ou `null` s'il n'existe pas.
 * @param slug identifiant lisible du produit
 * @param db connexion à utiliser (connexion partagée par défaut)
 */
export async function getProductBySlug(slug: string, db?: Db): Promise<Product | null> {
  const conn = db ?? (await getDb());
  if (!PRODUCTS_WITH_COMPLETE_PHOTOS.has(slug)) return null;
  const { rows } = await conn.query<ProductRow>(
    `SELECT ${PRODUCT_COLUMNS} FROM products WHERE slug = $1`,
    [slug],
  );
  return rows[0] ? mapProduct(rows[0]) : null;
}

/**
 * Liste les modèles de sacs, du prix de base le plus bas au plus élevé.
 * @param db connexion à utiliser (connexion partagée par défaut)
 */
export async function listBagModels(db?: Db): Promise<BagModel[]> {
  const conn = db ?? (await getDb());
  const { rows } = await conn.query<BagModelRow>(
    `SELECT ${BAG_MODEL_COLUMNS} FROM bag_models ORDER BY base_price ASC, name ASC`,
  );
  return rows.map(mapBagModel);
}

/**
 * Renvoie le modèle de sac correspondant au slug, ou `null`.
 * @param slug identifiant lisible du modèle
 * @param db connexion à utiliser (connexion partagée par défaut)
 */
export async function getBagModelBySlug(slug: string, db?: Db): Promise<BagModel | null> {
  const conn = db ?? (await getDb());
  const { rows } = await conn.query<BagModelRow>(
    `SELECT ${BAG_MODEL_COLUMNS} FROM bag_models WHERE slug = $1`,
    [slug],
  );
  return rows[0] ? mapBagModel(rows[0]) : null;
}

/**
 * Renvoie le modèle de sac correspondant à l'identifiant, ou `null`.
 * @param id identifiant (uuid) du modèle
 * @param db connexion à utiliser (connexion partagée par défaut)
 */
export async function getBagModelById(id: string, db?: Db): Promise<BagModel | null> {
  const conn = db ?? (await getDb());
  const { rows } = await conn.query<BagModelRow>(
    `SELECT ${BAG_MODEL_COLUMNS} FROM bag_models WHERE id = $1`,
    [id],
  );
  return rows[0] ? mapBagModel(rows[0]) : null;
}

/**
 * Liste les tissus du catalogue, triés par nom.
 * @param db connexion à utiliser (connexion partagée par défaut)
 */
export async function listFabrics(db?: Db): Promise<Fabric[]> {
  const conn = db ?? (await getDb());
  const { rows } = await conn.query<FabricRow>(
    `SELECT ${FABRIC_COLUMNS} FROM fabrics ORDER BY name ASC`,
  );
  return rows.map(mapFabric);
}

/**
 * Renvoie le tissu correspondant à l'identifiant, ou `null`.
 * @param id identifiant (uuid) du tissu
 * @param db connexion à utiliser (connexion partagée par défaut)
 */
export async function getFabricById(id: string, db?: Db): Promise<Fabric | null> {
  const conn = db ?? (await getDb());
  const { rows } = await conn.query<FabricRow>(
    `SELECT ${FABRIC_COLUMNS} FROM fabrics WHERE id = $1`,
    [id],
  );
  return rows[0] ? mapFabric(rows[0]) : null;
}

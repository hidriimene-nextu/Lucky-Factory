/**
 * Facts captured from db/seed.sql BEFORE the English translation.
 * These must stay identical after translation.
 */

export const TABLE_COUNTS: Record<string, number> = {
  users: 2,
  bag_models: 4,
  fabrics: 9,
  products: 12,
  customization_requests: 5,
  orders: 3,
  order_items: 4,
  order_status_history: 9,
};

// Products with a complete real photoshoot (see PRODUCTS_WITH_COMPLETE_PHOTOS
// in packages/db/src/catalog.ts) carry their full set of image keys instead
// of the generic 2-key placeholder pattern below.
const COMPLETE_PHOTOSHOOT_IMAGE_KEY_COUNTS: Record<string, number> = {
  "lucky-denim-indigo": 5,
  "lucky-baguette-tweed": 6,
  "lucky-hobo-camel": 5,
  "lucky-denim-rock": 4,
  "lucky-baguette-papillons": 5,
};

/** slug | price | stock | material | badges | is_unique | fabric_id | bag_model_id | image_keys */
export const PRODUCTS = [
  ["d0000000-0000-4000-8000-000000000001", "lucky-denim-indigo", 14900, 0, "jean", ["upcycle"], true, "c0000000-0000-4000-8000-000000000001", "b0000000-0000-4000-8000-000000000001"],
  ["d0000000-0000-4000-8000-000000000002", "lucky-denim-glacier", 16900, 1, "jean", ["nouveaute", "upcycle"], true, "c0000000-0000-4000-8000-000000000002", "b0000000-0000-4000-8000-000000000001"],
  ["d0000000-0000-4000-8000-000000000003", "lucky-hobo-lilas", 15900, 1, "velours", ["nouveaute", "edition-limitee"], true, "c0000000-0000-4000-8000-000000000003", "b0000000-0000-4000-8000-000000000002"],
  ["d0000000-0000-4000-8000-000000000004", "lucky-baguette-tweed", 22900, 1, "tweed", ["edition-limitee"], true, "c0000000-0000-4000-8000-000000000004", "b0000000-0000-4000-8000-000000000003"],
  ["d0000000-0000-4000-8000-000000000005", "lucky-hobo-camel", 24900, 1, "daim", ["edition-limitee", "upcycle"], true, "c0000000-0000-4000-8000-000000000005", "b0000000-0000-4000-8000-000000000002"],
  ["d0000000-0000-4000-8000-000000000006", "lucky-tote-lin", 18000, 2, "lin", ["upcycle"], false, "c0000000-0000-4000-8000-000000000006", "b0000000-0000-4000-8000-000000000004"],
  ["d0000000-0000-4000-8000-000000000007", "lucky-baguette-vichy", 12900, 0, "coton", ["nouveaute"], true, "c0000000-0000-4000-8000-000000000007", "b0000000-0000-4000-8000-000000000003"],
  ["d0000000-0000-4000-8000-000000000008", "lucky-denim-rock", 15900, 1, "simili-cuir", ["upcycle"], true, "c0000000-0000-4000-8000-000000000008", "b0000000-0000-4000-8000-000000000001"],
  ["d0000000-0000-4000-8000-000000000009", "lucky-baguette-papillons", 13900, 1, "motif", ["nouveaute", "edition-limitee"], true, "c0000000-0000-4000-8000-000000000009", "b0000000-0000-4000-8000-000000000003"],
  ["d0000000-0000-4000-8000-000000000010", "lucky-tote-denim", 19900, 0, "jean", ["upcycle"], true, "c0000000-0000-4000-8000-000000000001", "b0000000-0000-4000-8000-000000000004"],
  ["d0000000-0000-4000-8000-000000000011", "lucky-hobo-glacier", 14900, 1, "jean", ["nouveaute"], true, "c0000000-0000-4000-8000-000000000002", "b0000000-0000-4000-8000-000000000002"],
  ["d0000000-0000-4000-8000-000000000012", "lucky-tote-velours", 21900, 1, "velours", ["upcycle"], true, "c0000000-0000-4000-8000-000000000003", "b0000000-0000-4000-8000-000000000004"],
].map(([id, slug, price, stock, material, badges, is_unique, fabric_id, bag_model_id]) => ({
  id, slug, price, stock, material, badges, is_unique, fabric_id, bag_model_id,
  image_keys: Array.from(
    { length: COMPLETE_PHOTOSHOOT_IMAGE_KEY_COUNTS[slug as string] ?? 2 },
    (_, i) => `${slug}-${i + 1}`,
  ),
}));

export const PRODUCT_SLUGS = PRODUCTS.map((p) => p.slug as string);

/** Original French product names that are NOT already English. */
export const FRENCH_PRODUCT_NAME_WORDS = /\b(Lilas|Lin|Vichy|Papillons|Velours)\b/;

export const FABRICS = [
  ["c0000000-0000-4000-8000-000000000001", "jean-brut-501", "jean", "standard"],
  ["c0000000-0000-4000-8000-000000000002", "jean-delave-y2k", "jean", "rare"],
  ["c0000000-0000-4000-8000-000000000003", "velours-lilas", "velours", "rare"],
  ["c0000000-0000-4000-8000-000000000004", "tweed-bouclette", "tweed", "precieux"],
  ["c0000000-0000-4000-8000-000000000005", "daim-camel", "daim", "precieux"],
  ["c0000000-0000-4000-8000-000000000006", "lin-ecru", "lin", "standard"],
  ["c0000000-0000-4000-8000-000000000007", "coton-vichy", "coton", "standard"],
  ["c0000000-0000-4000-8000-000000000008", "simili-noir", "simili-cuir", "standard"],
  ["c0000000-0000-4000-8000-000000000009", "foulard-papillons", "motif", "rare"],
].map(([id, slug, material, tier]) => ({ id, slug, material, tier }));

/** Original French fabric names / origins (must all change). */
export const FRENCH_FABRIC_NAMES = [
  "Jean brut 501", "Jean délavé Y2K", "Velours côtelé lilas", "Tweed bouclette rose",
  "Daim camel", "Lin écru", "Coton vichy", "Simili-cuir noir", "Foulard papillons",
];
export const FRENCH_FABRIC_NAME_WORDS =
  /\b(jean brut|délavé|delave|côtelé|cotele|lilas|bouclette|daim|lin|écru|coton|vichy|simili|cuir|noir|foulard|papillons|velours)\b/i;
export const FRENCH_ORIGIN_WORDS = /\b(collecte|friperie|vide-grenier|don d'une|cliente)\b/i;

// Les 4 modèles partagent désormais un prix de base unique de 250 € : seuls
// les détails de personnalisation restent en supplément (voir
// packages/core/src/pricing.ts et db/seed.sql).
export const BAG_MODELS = [
  ["b0000000-0000-4000-8000-000000000001", "lucky-denim", 25000, 30, 22, 10, 2400, ["courte", "longue", "bandouliere"], "model-lucky-denim"],
  ["b0000000-0000-4000-8000-000000000002", "lucky-hobo", 25000, 34, 24, 8, 2600, ["courte", "chaine"], "model-lucky-hobo"],
  ["b0000000-0000-4000-8000-000000000003", "lucky-baguette", 25000, 26, 13, 6, 1300, ["courte", "chaine", "bandouliere"], "model-lucky-baguette"],
  ["b0000000-0000-4000-8000-000000000004", "lucky-tote", 25000, 40, 35, 12, 4200, ["courte", "longue"], "model-lucky-tote"],
].map(([id, slug, base_price, w, h, d, min_fabric_cm2, handle_options, image_key]) => ({
  id, slug, base_price, width_cm: String(w), height_cm: String(h), depth_cm: String(d),
  min_fabric_cm2, handle_options, image_key,
}));

export const CUSTOMIZATIONS = [
  { id: "e0000000-0000-4000-8000-000000000001", status: "ordered", price: 21000, bag_model_id: "b0000000-0000-4000-8000-000000000001", adapte: true, matiere: "jean", surface_cm2: 5200, confiance: 0.93, modeles: ["lucky-denim", "lucky-hobo", "lucky-baguette", "lucky-tote"], image_url: "/demo/garments/veste-jean-papa.jpg", anses: "bandouliere" },
  { id: "e0000000-0000-4000-8000-000000000002", status: "approved", price: 17900, bag_model_id: "b0000000-0000-4000-8000-000000000002", adapte: true, matiere: "velours", surface_cm2: 3100, confiance: 0.88, modeles: ["lucky-denim", "lucky-hobo", "lucky-baguette"], image_url: "/demo/garments/robe-velours-lilas.jpg", anses: "chaine" },
  { id: "e0000000-0000-4000-8000-000000000003", status: "rejected", price: 12000, bag_model_id: "b0000000-0000-4000-8000-000000000003", adapte: false, matiere: "coton", surface_cm2: 900, confiance: 0.81, modeles: [], image_url: "/demo/garments/tshirt-troue.jpg", anses: "courte" },
  { id: "e0000000-0000-4000-8000-000000000004", status: "pending_review", price: 26900, bag_model_id: "b0000000-0000-4000-8000-000000000004", adapte: true, matiere: "tweed", surface_cm2: 6400, confiance: 0.9, modeles: ["lucky-denim", "lucky-hobo", "lucky-baguette", "lucky-tote"], image_url: "/demo/garments/manteau-tweed-mamie.jpg", anses: "longue" },
  { id: "e0000000-0000-4000-8000-000000000005", status: "pending_review", price: 14900, bag_model_id: "b0000000-0000-4000-8000-000000000003", adapte: true, matiere: "motif", surface_cm2: 1800, confiance: 0.74, modeles: ["lucky-baguette"], image_url: "/demo/garments/jupe-foulard.jpg", anses: "chaine" },
];

export const ANALYSIS_KEYS = [
  "adapte", "confiance", "couleurs", "defauts", "etat", "matiere",
  "modeles_compatibles", "raison", "surface_cm2",
].sort();

export const FRENCH_RAISONS = [
  "Jean épais en bon état, surface suffisante pour tous les modèles.",
  "Velours souple et sans défaut, idéal pour un hobo.",
  "Jersey trop fin et trop abîmé, surface insuffisante.",
  "Tweed de belle qualité, la doublure sera remplacée.",
  "Imprimé fort, surface juste suffisante pour une baguette.",
];

export const ORDERS = [
  ["f0000000-0000-4000-8000-000000000001", 34800, 0, 34800, "delivered"],
  ["f0000000-0000-4000-8000-000000000002", 12900, 0, 12900, "paid"],
  ["f0000000-0000-4000-8000-000000000003", 21000, 0, 21000, "awaiting_garment"],
].map(([id, subtotal, shipping, total, status]) => ({ id, subtotal, shipping, total, status }));

export const ORDER_ITEMS = [
  ["10000000-0000-4000-8000-000000000001", "f0000000-0000-4000-8000-000000000001", "product", 14900, 1],
  ["10000000-0000-4000-8000-000000000002", "f0000000-0000-4000-8000-000000000001", "product", 19900, 1],
  ["10000000-0000-4000-8000-000000000003", "f0000000-0000-4000-8000-000000000002", "product", 12900, 1],
  ["10000000-0000-4000-8000-000000000004", "f0000000-0000-4000-8000-000000000003", "customization", 21000, 1],
].map(([id, order_id, kind, unit_price, quantity]) => ({ id, order_id, kind, unit_price, quantity }));

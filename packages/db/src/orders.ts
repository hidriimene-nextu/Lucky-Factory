/**
 * Accès aux commandes : création, lecture, liste, changements de statut,
 * session Stripe et historique.
 *
 * Règles :
 * - les prix, libellés, stocks et statuts sont toujours relus en base
 *   (les prix éventuellement fournis par le client sont ignorés) ;
 * - toutes les requêtes sont paramétrées ;
 * - l'interface `Db` n'offre pas de transaction et, avec `pg`, un pool peut
 *   utiliser une connexion différente par requête : chaque écriture qui touche
 *   plusieurs tables est donc faite en UNE seule instruction SQL à l'aide de
 *   CTE modifiantes (`WITH ... INSERT ... RETURNING`), atomique par nature.
 */
import { randomUUID } from "node:crypto";
import { getDb, type Db } from "@lf/db/connection";
import {
  OrderSchema,
  ShippingAddressSchema,
  ShippingMethodSchema,
  type Order,
  type OrderStatus,
  type ShippingAddress,
  type ShippingMethod,
} from "@lf/core/schemas";
import { canTransition, isCustomFlow } from "@lf/core/orders";
import { shippingCost } from "@lf/core/pricing";

/** Codes d'erreur métier des commandes. */
export type OrderErrorCode = "not_found" | "invalid" | "invalid_transition" | "out_of_stock";

/** Erreur métier levée par les fonctions de ce module. */
export class OrderError extends Error {
  /** Code d'erreur exploitable par l'appelant (API, interface). */
  readonly code: OrderErrorCode;

  constructor(code: OrderErrorCode, message: string) {
    super(message);
    this.name = "OrderError";
    this.code = code;
  }
}

/** Article demandé à la création d'une commande (aucun prix : il est relu en base). */
export interface CreateOrderItemInput {
  /** Type de ligne : produit du catalogue ou personnalisation. */
  kind: "product" | "customization";
  /** Identifiant du produit (obligatoire si `kind = "product"`). */
  productId?: string;
  /** Identifiant de la demande de personnalisation (obligatoire si `kind = "customization"`). */
  customizationId?: string;
  /** Quantité (entier >= 1). */
  quantity: number;
}

/** Données d'entrée de {@link createOrder}. */
export interface CreateOrderInput {
  /** Articles commandés (au moins un). */
  items: CreateOrderItemInput[];
  /** Coordonnées du client. */
  customer: { email: string; name: string };
  /** Code pays ISO 3166-1 alpha-2 de livraison. */
  country: string;
  /** Identifiant du compte client, absent pour une commande invité. */
  userId?: string;
  /** Adresse de livraison (facultative ; `null` en base si absente). */
  shippingAddress?: ShippingAddress | null;
  /** Mode de livraison (par défaut `standard`). */
  shippingMethod?: ShippingMethod;
}

/** Filtres de {@link listOrders}. */
export interface ListOrdersFilter {
  /** Ne garder que les commandes dans ce statut. */
  status?: OrderStatus;
  /** Ne garder que les commandes rattachées à ce compte client. */
  userId?: string;
}

/** Entrée de l'historique des statuts d'une commande. */
export interface OrderHistoryEntry {
  /** Statut d'origine (`null` pour le statut initial). */
  from: OrderStatus | null;
  /** Nouveau statut. */
  to: OrderStatus;
  /** Date du changement. */
  changedAt: Date;
}

/** Ligne brute de la table `orders`. */
interface OrderRow {
  id: string;
  email: string;
  customer_name: string | null;
  country: string | null;
  subtotal: number;
  shipping: number;
  total: number;
  status: string;
  stripe_session_id: string | null;
  shipping_address: unknown;
  shipping_method: string;
  created_at: Date | string;
}

/** Ligne brute de la table `order_items`. */
interface OrderItemRow {
  id: string;
  order_id: string;
  kind: string;
  product_id: string | null;
  customization_id: string | null;
  name: string;
  unit_price: number;
  quantity: number;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Indique si la chaîne est un uuid syntaxiquement valide (évite une erreur SQL). */
function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_RE.test(value);
}

/** Colonnes lues pour une commande. */
const ORDER_COLUMNS =
  "id::text AS id, email, customer_name, country, subtotal, shipping, total, status, stripe_session_id, " +
  "shipping_address, shipping_method, created_at";

/** Colonnes lues pour une ligne de commande. */
const ITEM_COLUMNS =
  "id::text AS id, order_id::text AS order_id, kind, product_id::text AS product_id, " +
  "customization_id::text AS customization_id, name, unit_price, quantity";

/** Convertit une commande et ses lignes (snake_case) en objet `Order` validé. */
function toOrder(row: OrderRow, items: OrderItemRow[]): Order {
  return OrderSchema.parse({
    id: row.id,
    email: row.email,
    customerName: row.customer_name,
    country: row.country?.trim() ?? null,
    items: items.map((i) => ({
      id: i.id,
      kind: i.kind,
      productId: i.product_id,
      customizationId: i.customization_id,
      name: i.name,
      unitPrice: Number(i.unit_price),
      quantity: Number(i.quantity),
    })),
    subtotal: Number(row.subtotal),
    shipping: Number(row.shipping),
    total: Number(row.total),
    status: row.status,
    stripeSessionId: row.stripe_session_id,
    shippingAddress:
      typeof row.shipping_address === "string" ? JSON.parse(row.shipping_address) : (row.shipping_address ?? null),
    shippingMethod: row.shipping_method,
    createdAt: row.created_at,
  });
}

/** Charge les lignes de plusieurs commandes, regroupées par identifiant de commande. */
async function loadItems(db: Db, orderIds: string[]): Promise<Map<string, OrderItemRow[]>> {
  const byOrder = new Map<string, OrderItemRow[]>();
  if (orderIds.length === 0) return byOrder;
  const { rows } = await db.query<OrderItemRow>(
    `SELECT ${ITEM_COLUMNS} FROM order_items WHERE order_id = ANY($1::uuid[]) ORDER BY order_id, id`,
    [orderIds],
  );
  for (const r of rows) {
    const list = byOrder.get(r.order_id) ?? [];
    list.push(r);
    byOrder.set(r.order_id, list);
  }
  return byOrder;
}

/** Résout la connexion : celle fournie ou la connexion partagée. */
async function resolveDb(db?: Db): Promise<Db> {
  return db ?? (await getDb());
}

/** Lit une commande existante ou lève `not_found`. */
async function requireOrder(id: string, db: Db): Promise<Order> {
  const order = await getOrder(id, db);
  if (!order) throw new OrderError("not_found", `Commande introuvable : ${id}`);
  return order;
}

/**
 * Crée une commande au statut `pending_payment`.
 *
 * Les prix, libellés, stocks et statuts sont relus en base. Validation :
 * - liste vide, quantité < 1, pièce unique en quantité > 1, personnalisation
 *   ni `approved` ni `pending_review`, coordonnées ou pays invalides → `invalid` ;
 * - produit ou personnalisation inconnus → `not_found` ;
 * - stock nul ou insuffisant → `out_of_stock`.
 *
 * La commande, ses lignes et la première entrée d'historique (`null` →
 * `pending_payment`) sont insérées en une seule instruction SQL (atomique).
 *
 * @param input articles, client, pays et éventuel compte client
 * @param db connexion (par défaut la connexion partagée)
 */
export async function createOrder(input: CreateOrderInput, db?: Db): Promise<Order> {
  const conn = await resolveDb(db);
  const items = Array.isArray(input?.items) ? input.items : [];
  if (items.length === 0) throw new OrderError("invalid", "La commande doit contenir au moins un article");

  for (const item of items) {
    if (!Number.isInteger(item.quantity) || item.quantity < 1) {
      throw new OrderError("invalid", "La quantité doit être un entier supérieur ou égal à 1");
    }
    if (item.kind === "product") {
      if (!isUuid(item.productId)) throw new OrderError("not_found", `Produit introuvable : ${String(item.productId)}`);
    } else if (item.kind === "customization") {
      if (!isUuid(item.customizationId)) {
        throw new OrderError("not_found", `Personnalisation introuvable : ${String(item.customizationId)}`);
      }
    } else {
      throw new OrderError("invalid", `Type d'article inconnu : ${String((item as { kind: unknown }).kind)}`);
    }
  }

  const email = typeof input.customer?.email === "string" ? input.customer.email.trim() : "";
  const name = typeof input.customer?.name === "string" ? input.customer.name.trim() : "";
  const country = typeof input.country === "string" ? input.country.trim().toUpperCase() : "";
  if (!email || !name) throw new OrderError("invalid", "Email et nom du client obligatoires");
  if (!/^[A-Z]{2}$/.test(country)) throw new OrderError("invalid", `Pays invalide : ${String(input.country)}`);
  if (input.userId !== undefined && input.userId !== null && !isUuid(input.userId)) {
    throw new OrderError("invalid", `Identifiant de compte invalide : ${String(input.userId)}`);
  }

  const method = ShippingMethodSchema.safeParse(input.shippingMethod ?? "standard");
  if (!method.success) throw new OrderError("invalid", `Mode de livraison invalide : ${String(input.shippingMethod)}`);
  const shippingMethod = method.data;
  let shippingAddress: ShippingAddress | null = null;
  if (input.shippingAddress !== undefined && input.shippingAddress !== null) {
    const address = ShippingAddressSchema.safeParse(input.shippingAddress);
    if (!address.success) throw new OrderError("invalid", "Adresse de livraison invalide");
    shippingAddress = address.data;
  }

  // Lecture des produits et personnalisations référencés.
  const productIds = [...new Set(items.filter((i) => i.kind === "product").map((i) => i.productId!.toLowerCase()))];
  const customIds = [
    ...new Set(items.filter((i) => i.kind === "customization").map((i) => i.customizationId!.toLowerCase())),
  ];

  const products = new Map<string, { name: string; price: number; stock: number; isUnique: boolean }>();
  if (productIds.length > 0) {
    const { rows } = await conn.query<{ id: string; name: string; price: number; stock: number; is_unique: boolean }>(
      "SELECT id::text AS id, name, price, stock, is_unique FROM products WHERE id = ANY($1::uuid[])",
      [productIds],
    );
    for (const r of rows) {
      products.set(r.id, { name: r.name, price: Number(r.price), stock: Number(r.stock), isUnique: r.is_unique });
    }
  }

  const customs = new Map<string, { price: number; status: string; modelName: string | null }>();
  if (customIds.length > 0) {
    const { rows } = await conn.query<{ id: string; price: number; status: string; model_name: string | null }>(
      `SELECT c.id::text AS id, c.price, c.status, m.name AS model_name
         FROM customization_requests c
         LEFT JOIN bag_models m ON m.id = c.bag_model_id
        WHERE c.id = ANY($1::uuid[])`,
      [customIds],
    );
    for (const r of rows) customs.set(r.id, { price: Number(r.price), status: r.status, modelName: r.model_name });
  }

  // Construction des lignes à partir des données de la base.
  const lines: Order["items"] = [];
  const qtyByProduct = new Map<string, number>();
  for (const item of items) {
    if (item.kind === "product") {
      const id = item.productId!.toLowerCase();
      const p = products.get(id);
      if (!p) throw new OrderError("not_found", `Produit introuvable : ${item.productId}`);
      const total = (qtyByProduct.get(id) ?? 0) + item.quantity;
      qtyByProduct.set(id, total);
      if (p.isUnique && total > 1) {
        throw new OrderError("invalid", `« ${p.name} » est une pièce unique : quantité maximale 1`);
      }
      lines.push({
        id: randomUUID(),
        kind: "product",
        productId: id,
        customizationId: null,
        name: p.name,
        unitPrice: p.price,
        quantity: item.quantity,
      });
    } else {
      const id = item.customizationId!.toLowerCase();
      const c = customs.get(id);
      if (!c) throw new OrderError("not_found", `Personnalisation introuvable : ${item.customizationId}`);
      if (c.status !== "approved" && c.status !== "pending_review") {
        throw new OrderError("invalid", `Personnalisation non commandable (statut ${c.status})`);
      }
      if (item.quantity !== 1) throw new OrderError("invalid", "Une personnalisation se commande à l'unité");
      lines.push({
        id: randomUUID(),
        kind: "customization",
        productId: null,
        customizationId: id,
        name: c.modelName ? `Custom bag – ${c.modelName}` : "Custom bag",
        unitPrice: c.price,
        quantity: 1,
      });
    }
  }

  // Contrôle des stocks (quantités cumulées par produit).
  for (const [id, qty] of qtyByProduct) {
    const p = products.get(id)!;
    if (p.stock <= 0 || qty > p.stock) {
      throw new OrderError("out_of_stock", `Stock insuffisant pour « ${p.name} »`);
    }
  }

  const subtotal = lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0);
  let shipping: number;
  try {
    shipping = shippingCost(country, subtotal, shippingMethod);
  } catch (err) {
    throw new OrderError("invalid", err instanceof Error ? err.message : `Pays non livré : ${country}`);
  }

  const orderId = randomUUID();
  // Validation complète avant toute écriture.
  const draft = OrderSchema.safeParse({
    id: orderId,
    email,
    customerName: name,
    country,
    items: lines,
    subtotal,
    shipping,
    total: subtotal + shipping,
    status: "pending_payment",
    stripeSessionId: null,
    shippingAddress,
    shippingMethod,
    createdAt: new Date(),
  });
  if (!draft.success) throw new OrderError("invalid", `Commande invalide : ${draft.error.message}`);

  // Commande + lignes + historique en une seule instruction (atomique).
  await conn.query(
    `WITH o AS (
       INSERT INTO orders (id, user_id, email, customer_name, country, subtotal, shipping, total, status,
                           shipping_address, shipping_method)
       VALUES ($1::uuid, $2::uuid, $3, $4, $5, $6, $7, $8, 'pending_payment', $16::jsonb, $17)
       RETURNING id
     ),
     i AS (
       INSERT INTO order_items (id, order_id, kind, product_id, customization_id, name, unit_price, quantity)
       SELECT l.id, o.id, l.kind, l.product_id, l.customization_id, l.name, l.unit_price, l.quantity
         FROM o, unnest($9::uuid[], $10::text[], $11::uuid[], $12::uuid[], $13::text[], $14::int[], $15::int[])
              AS l(id, kind, product_id, customization_id, name, unit_price, quantity)
       RETURNING id
     ),
     h AS (
       INSERT INTO order_status_history (order_id, from_status, to_status)
       SELECT id, NULL, 'pending_payment' FROM o
       RETURNING id
     )
     SELECT id::text AS id FROM o`,
    [
      orderId,
      input.userId ?? null,
      email,
      name,
      country,
      subtotal,
      shipping,
      subtotal + shipping,
      lines.map((l) => l.id),
      lines.map((l) => l.kind),
      lines.map((l) => l.productId),
      lines.map((l) => l.customizationId),
      lines.map((l) => l.name),
      lines.map((l) => l.unitPrice),
      lines.map((l) => l.quantity),
      shippingAddress === null ? null : JSON.stringify(shippingAddress),
      shippingMethod,
    ],
  );

  return requireOrder(orderId, conn);
}

/**
 * Renvoie une commande avec ses lignes, ou `null` si elle n'existe pas.
 *
 * @param id identifiant de la commande
 * @param db connexion (par défaut la connexion partagée)
 */
export async function getOrder(id: string, db?: Db): Promise<Order | null> {
  if (!isUuid(id)) return null;
  const conn = await resolveDb(db);
  const { rows } = await conn.query<OrderRow>(`SELECT ${ORDER_COLUMNS} FROM orders WHERE id = $1::uuid`, [id]);
  const row = rows[0];
  if (!row) return null;
  const items = await loadItems(conn, [row.id]);
  return toOrder(row, items.get(row.id) ?? []);
}

/**
 * Liste les commandes, de la plus récente à la plus ancienne, avec leurs lignes.
 *
 * @param filter filtre facultatif sur le statut
 * @param db connexion (par défaut la connexion partagée)
 */
export async function listOrders(filter?: ListOrdersFilter, db?: Db): Promise<Order[]> {
  const conn = await resolveDb(db);
  const params: unknown[] = [];
  const conditions: string[] = [];
  if (filter?.status) {
    params.push(filter.status);
    conditions.push(`status = $${params.length}`);
  }
  if (filter?.userId) {
    if (!isUuid(filter.userId)) return [];
    params.push(filter.userId);
    conditions.push(`user_id = $${params.length}::uuid`);
  }
  const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
  const { rows } = await conn.query<OrderRow>(
    `SELECT ${ORDER_COLUMNS} FROM orders ${where} ORDER BY created_at DESC, id DESC`,
    params,
  );
  const items = await loadItems(
    conn,
    rows.map((r) => r.id),
  );
  return rows.map((r) => toOrder(r, items.get(r.id) ?? []));
}

/**
 * Fait passer une commande au statut `to` si la transition est autorisée
 * (parcours personnalisé si la commande contient une personnalisation).
 * Le statut, `updated_at` et l'historique sont mis à jour en une seule instruction.
 *
 * @throws {OrderError} `not_found` si la commande n'existe pas,
 *   `invalid_transition` si la transition est refusée
 */
export async function updateOrderStatus(id: string, to: OrderStatus, db?: Db): Promise<Order> {
  const conn = await resolveDb(db);
  const order = await requireOrder(id, conn);
  const from = order.status;
  if (!canTransition(from, to, { custom: isCustomFlow(order) })) {
    throw new OrderError("invalid_transition", `Transition interdite : ${from} → ${to}`);
  }
  // La condition sur le statut courant protège contre une modification concurrente.
  const { rows } = await conn.query<{ id: string }>(
    `WITH u AS (
       UPDATE orders SET status = $2, updated_at = now()
        WHERE id = $1::uuid AND status = $3
       RETURNING id
     ),
     h AS (
       INSERT INTO order_status_history (order_id, from_status, to_status)
       SELECT id, $3, $2 FROM u
       RETURNING id
     )
     SELECT id::text AS id FROM u`,
    [order.id, to, from],
  );
  if (rows.length === 0) {
    throw new OrderError("invalid_transition", `Le statut de la commande a changé entre-temps (${from})`);
  }
  return requireOrder(order.id, conn);
}

/**
 * Enregistre l'identifiant de session Stripe Checkout d'une commande.
 *
 * @throws {OrderError} `not_found` si la commande n'existe pas
 */
export async function setStripeSession(id: string, sessionId: string, db?: Db): Promise<Order> {
  if (!isUuid(id)) throw new OrderError("not_found", `Commande introuvable : ${id}`);
  const conn = await resolveDb(db);
  const { rows } = await conn.query<{ id: string }>(
    "UPDATE orders SET stripe_session_id = $2, updated_at = now() WHERE id = $1::uuid RETURNING id::text AS id",
    [id, sessionId],
  );
  if (rows.length === 0) throw new OrderError("not_found", `Commande introuvable : ${id}`);
  return requireOrder(rows[0]!.id, conn);
}

/**
 * Renvoie l'historique des statuts d'une commande, du plus ancien au plus récent.
 * Une commande inconnue renvoie une liste vide.
 *
 * @param id identifiant de la commande
 * @param db connexion (par défaut la connexion partagée)
 */
export async function getOrderHistory(id: string, db?: Db): Promise<OrderHistoryEntry[]> {
  if (!isUuid(id)) return [];
  const conn = await resolveDb(db);
  const { rows } = await conn.query<{ from_status: string | null; to_status: string; changed_at: Date | string }>(
    `SELECT from_status, to_status, changed_at
       FROM order_status_history
      WHERE order_id = $1::uuid
      ORDER BY changed_at ASC, id ASC`,
    [id],
  );
  return rows.map((r) => ({
    from: r.from_status as OrderStatus | null,
    to: r.to_status as OrderStatus,
    changedAt: new Date(r.changed_at),
  }));
}

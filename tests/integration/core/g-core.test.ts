/**
 * Gate g-core (node) : les briques core / db / ai / images fonctionnent ensemble.
 */
import fs from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createDb, type Db } from "@lf/db/connection";
import { listBagModels, listFabrics, listProducts } from "@lf/db/catalog";
import {
  createCustomizationRequest,
  getCustomizationRequest,
  reviewCustomizationRequest,
} from "@lf/db/customizations";
import { createOrder, getOrderHistory, updateOrderStatus } from "@lf/db/orders";
import { analyzeFabric } from "@lf/ai/analyze";
import { generatePreview } from "@lf/ai/preview";
import { computeCustomPrice, MAX_CUSTOM_PRICE, MIN_CUSTOM_PRICE } from "@lf/core/pricing";
import { addItem, cartTotals, customizationToCartItem, emptyCart, productToCartItem } from "@lf/core/cart";
import type { BagModel, FabricAnalysis, FabricTier, OrderStatus } from "@lf/core/schemas";
import { getImage } from "../../../apps/web/lib/images";

const PUBLIC_DIR = path.join(process.cwd(), "apps", "web", "public");
const IMAGE = "https://example.com/uploads/veste-jean.jpg";
const MOCK_ENV = {} as Record<string, string | undefined>;

let db: Db;

beforeAll(async () => {
  db = await createDb({ dataDir: "memory://" });
}, 60_000);

afterAll(async () => {
  await db?.close();
});

/** Gamme du tissu catalogue de même matière que l'analyse (standard à défaut). */
async function tierFor(analysis: FabricAnalysis): Promise<FabricTier> {
  const fabrics = await listFabrics(db);
  return fabrics.find((f) => f.material === analysis.matiere)?.tier ?? "standard";
}

/** Choisit un modèle compatible avec l'analyse si possible, sinon le premier. */
function pickModel(models: BagModel[], analysis: FabricAnalysis): BagModel {
  return models.find((m) => analysis.modeles_compatibles.includes(m.slug)) ?? models[0]!;
}

/** Enchaîne analyse -> aperçu -> prix -> création de la demande. */
async function buildCustomization() {
  const analysis = await analyzeFabric(IMAGE, { env: MOCK_ENV });
  const models = await listBagModels(db);
  expect(models.length).toBeGreaterThan(0);
  const model = pickModel(models, analysis);
  const options = { anses: model.handleOptions[0], details: ["doublure-satin", "clous"] };
  const preview = await generatePreview(IMAGE, model, { ...options, fabricLabel: analysis.matiere }, { env: MOCK_ENV });
  const tier = await tierFor(analysis);
  const price = computeCustomPrice(model, tier, options);
  const created = await createCustomizationRequest(
    { imageUrl: IMAGE, analysis, previewUrl: preview.url, bagModelId: model.id, options, price },
    db,
  );
  return { analysis, model, options, preview, price, created };
}

describe("g-core", () => {
  it("1. analyzeFabric -> generatePreview -> computeCustomPrice -> createCustomizationRequest -> getCustomizationRequest", async () => {
    const { analysis, model, options, preview, price, created } = await buildCustomization();

    expect(preview.mock).toBe(true);
    expect(typeof preview.url).toBe("string");
    expect(preview.url.length).toBeGreaterThan(0);
    expect(Number.isInteger(price)).toBe(true);
    expect(price).toBeGreaterThanOrEqual(MIN_CUSTOM_PRICE);
    expect(price).toBeLessThanOrEqual(MAX_CUSTOM_PRICE);
    expect(created.status).toBe("pending_review");

    const fetched = await getCustomizationRequest(created.id, db);
    expect(fetched).not.toBeNull();
    expect(fetched!.analysis).toStrictEqual(analysis);
    expect(fetched!.price).toBe(price);
    expect(fetched!.previewUrl).toBe(preview.url);
    expect(fetched!.bagModelId).toBe(model.id);
    expect(fetched!.options).toStrictEqual(options);
    expect(fetched!.imageUrl).toBe(IMAGE);
  }, 60_000);

  it("3. createOrder (produit en stock + personnalisation approuvée) -> parcours custom -> historique, total = cartTotals", async () => {
    const { created } = await buildCustomization();
    const approved = await reviewCustomizationRequest(created.id, "approve", "OK atelier", db);
    expect(approved.status).toBe("approved");

    const products = await listProducts({ inStock: true }, db);
    expect(products.length).toBeGreaterThan(0);
    const product = products[0]!;
    expect(product.stock).toBeGreaterThan(0);

    const country = "US";
    const order = await createOrder(
      {
        items: [
          { kind: "product", productId: product.id, quantity: 1 },
          { kind: "customization", customizationId: approved.id, quantity: 1 },
        ],
        customer: { email: "cliente@example.com", name: "Cliente Test" },
        country,
      },
      db,
    );
    expect(order.status).toBe("pending_payment");
    expect(order.items).toHaveLength(2);

    // Contrat panier <-> commande.
    let cart = emptyCart();
    cart = addItem(cart, productToCartItem(product));
    cart = addItem(cart, customizationToCartItem(approved, "Sac personnalisé"));
    const totals = cartTotals(cart, country);
    expect(order.subtotal).toBe(totals.subtotal);
    expect(order.shipping).toBe(totals.shipping);
    expect(order.total).toBe(totals.total);

    const flow: OrderStatus[] = ["paid", "awaiting_garment", "garment_received", "in_production", "shipped", "delivered"];
    let current = order;
    for (const to of flow) {
      current = await updateOrderStatus(current.id, to, db);
      expect(current.status).toBe(to);
    }

    const history = await getOrderHistory(order.id, db);
    expect(history).toHaveLength(7);
    expect(history[0]!.from).toBeNull();
    expect(history[0]!.to).toBe("pending_payment");
    expect(history.map((h) => h.to)).toStrictEqual(["pending_payment", ...flow]);
    expect(history[history.length - 1]!.to).toBe("delivered");
  }, 60_000);

  it("5. getImage renvoie un fichier existant pour chaque slug produit et chaque model-<slug>", async () => {
    const products = await listProducts({}, db);
    const models = await listBagModels(db);
    expect(products.length).toBeGreaterThan(0);
    expect(models.length).toBeGreaterThan(0);

    const keys = [...products.map((p) => p.slug), ...models.map((m) => `model-${m.slug}`)];
    const missing: string[] = [];
    for (const key of keys) {
      const entry = getImage(key);
      const file = path.join(PUBLIC_DIR, entry.src.replace(/^\//, ""));
      if (!fs.existsSync(file) || entry.src.endsWith("placeholder.svg")) missing.push(`${key} -> ${entry.src}`);
    }
    expect(missing).toStrictEqual([]);
  }, 60_000);
});

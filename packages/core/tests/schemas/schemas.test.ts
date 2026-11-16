import { describe, expect, it } from "vitest";
import {
  BADGES,
  BadgeSchema,
  BagModelSchema,
  CUSTOMIZATION_STATUSES,
  CustomizationRequestSchema,
  CustomizationStatusSchema,
  FABRIC_TIERS,
  FabricAnalysisSchema,
  FabricSchema,
  FabricTierSchema,
  MATERIALS,
  MaterialSchema,
  ORDER_STATUSES,
  OrderItemSchema,
  OrderSchema,
  OrderStatusSchema,
  ProductSchema,
} from "@lf/core/schemas";

const ok = (schema: { safeParse: (v: unknown) => { success: boolean } }, v: unknown) =>
  schema.safeParse(v).success;

const bagModel = () => ({
  id: "bm_1",
  slug: "cabas-classique",
  name: "Cabas classique",
  description: "Un cabas du quotidien",
  basePrice: 8900,
  sizeCm: { w: 40, h: 35, d: 12 },
  minFabricCm2: 2400,
  handleOptions: ["courtes", "longues"],
  imageKey: "bags/cabas.jpg",
});

const fabric = () => ({
  id: "fab_1",
  slug: "jean-brut-indigo",
  name: "Jean brut indigo",
  material: "jean",
  tier: "standard",
  color: "indigo",
  story: "Issu d'un stock dormant",
  origin: null as string | null,
});

const product = () => ({
  id: "p_1",
  slug: "cabas-jean-indigo",
  name: "Cabas jean indigo",
  description: "Pièce unique",
  story: "Une histoire",
  price: 12900,
  material: "jean",
  fabricId: "fab_1",
  bagModelId: "bm_1",
  stock: 1,
  isUnique: true,
  badges: ["upcycle"],
  imageKeys: ["products/p1.jpg"],
  createdAt: "2026-11-10T12:00:00.000Z",
});

const analysis = () => ({
  adapte: true,
  matiere: "velours",
  couleurs: ["bordeaux"],
  etat: "bon",
  defauts: [] as string[],
  surface_cm2: 3000,
  modeles_compatibles: ["cabas-classique"],
  raison: "Tissu solide et surface suffisante",
  confiance: 0.85,
});

const customization = () => ({
  id: "c_1",
  imageUrl: "https://example.com/img.jpg",
  analysis: analysis(),
  previewUrl: null as string | null,
  bagModelId: "bm_1",
  options: { anses: "longues", details: ["poche-interieure"] },
  price: 14900,
  status: "pending_review",
  reviewNote: null as string | null,
  createdAt: "2026-11-10T12:00:00.000Z",
});

const productItem = () => ({
  id: "oi_1",
  kind: "product",
  productId: "p_1",
  customizationId: null as string | null,
  name: "Cabas jean indigo",
  unitPrice: 12900,
  quantity: 1,
});

const customItem = () => ({
  id: "oi_2",
  kind: "customization",
  productId: null as string | null,
  customizationId: "c_1",
  name: "Sac sur mesure",
  unitPrice: 14900,
  quantity: 1,
});

const order = () => ({
  id: "o_1",
  email: "client@example.com",
  customerName: "Jeanne Dupont",
  country: "FR",
  items: [productItem()],
  subtotal: 12900,
  shipping: 590,
  total: 13490,
  status: "pending_payment",
  stripeSessionId: null as string | null,
  createdAt: "2026-11-10T12:00:00.000Z",
});

describe("constants", () => {
  it("MATERIALS exact", () => {
    expect([...MATERIALS]).toEqual(["jean", "velours", "tweed", "daim", "lin", "coton", "simili-cuir", "motif", "autre"]);
  });
  it("FABRIC_TIERS exact", () => {
    expect([...FABRIC_TIERS]).toEqual(["standard", "rare", "precieux"]);
  });
  it("BADGES exact", () => {
    expect([...BADGES]).toEqual(["nouveaute", "upcycle", "edition-limitee"]);
  });
  it("ORDER_STATUSES exact", () => {
    expect([...ORDER_STATUSES]).toEqual([
      "pending_payment", "paid", "awaiting_garment", "garment_received",
      "in_production", "shipped", "delivered", "cancelled",
    ]);
  });
  it("CUSTOMIZATION_STATUSES exact", () => {
    expect([...CUSTOMIZATION_STATUSES]).toEqual(["pending_review", "approved", "rejected", "ordered"]);
  });
});

describe("enum schemas", () => {
  it("accept every constant value", () => {
    for (const m of MATERIALS) expect(ok(MaterialSchema, m)).toBe(true);
    for (const t of FABRIC_TIERS) expect(ok(FabricTierSchema, t)).toBe(true);
    for (const b of BADGES) expect(ok(BadgeSchema, b)).toBe(true);
    for (const s of ORDER_STATUSES) expect(ok(OrderStatusSchema, s)).toBe(true);
    for (const s of CUSTOMIZATION_STATUSES) expect(ok(CustomizationStatusSchema, s)).toBe(true);
  });
  it("reject unknown material", () => expect(ok(MaterialSchema, "soie")).toBe(false));
  it("reject unknown tier", () => expect(ok(FabricTierSchema, "luxe")).toBe(false));
  it("reject unknown badge", () => expect(ok(BadgeSchema, "promo")).toBe(false));
  it("reject unknown order status", () => expect(ok(OrderStatusSchema, "refunded")).toBe(false));
  it("reject unknown customization status", () => expect(ok(CustomizationStatusSchema, "draft")).toBe(false));
});

describe("BagModelSchema", () => {
  it("valid fixture parses", () => expect(ok(BagModelSchema, bagModel())).toBe(true));
  it("rejects non-kebab slug", () => expect(ok(BagModelSchema, { ...bagModel(), slug: "Cabas Classique" })).toBe(false));
  it("rejects slug with underscore", () => expect(ok(BagModelSchema, { ...bagModel(), slug: "cabas_classique" })).toBe(false));
  it("rejects zero basePrice", () => expect(ok(BagModelSchema, { ...bagModel(), basePrice: 0 })).toBe(false));
  it("rejects negative basePrice", () => expect(ok(BagModelSchema, { ...bagModel(), basePrice: -100 })).toBe(false));
  it("rejects float basePrice", () => expect(ok(BagModelSchema, { ...bagModel(), basePrice: 89.5 })).toBe(false));
  it("rejects non-positive size", () => expect(ok(BagModelSchema, { ...bagModel(), sizeCm: { w: 0, h: 35, d: 12 } })).toBe(false));
  it("rejects missing size dim", () => expect(ok(BagModelSchema, { ...bagModel(), sizeCm: { w: 40, h: 35 } })).toBe(false));
  it("rejects float minFabricCm2", () => expect(ok(BagModelSchema, { ...bagModel(), minFabricCm2: 10.5 })).toBe(false));
  it("rejects zero minFabricCm2", () => expect(ok(BagModelSchema, { ...bagModel(), minFabricCm2: 0 })).toBe(false));
  it("rejects empty handleOptions", () => expect(ok(BagModelSchema, { ...bagModel(), handleOptions: [] })).toBe(false));
  it("rejects missing imageKey", () => {
    const { imageKey: _i, ...rest } = bagModel();
    expect(ok(BagModelSchema, rest)).toBe(false);
  });
});

describe("FabricSchema", () => {
  it("valid fixture parses (origin null)", () => expect(ok(FabricSchema, fabric())).toBe(true));
  it("valid with origin string", () => expect(ok(FabricSchema, { ...fabric(), origin: "Lyon" })).toBe(true));
  it("rejects unknown material", () => expect(ok(FabricSchema, { ...fabric(), material: "soie" })).toBe(false));
  it("rejects unknown tier", () => expect(ok(FabricSchema, { ...fabric(), tier: "luxe" })).toBe(false));
  it("rejects missing origin", () => {
    const { origin: _o, ...rest } = fabric();
    expect(ok(FabricSchema, rest)).toBe(false);
  });
});

describe("ProductSchema", () => {
  it("valid fixture parses", () => expect(ok(ProductSchema, product())).toBe(true));
  it("coerces createdAt ISO string to Date", () => {
    const r = ProductSchema.safeParse(product());
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.createdAt).toBeInstanceOf(Date);
      expect(r.data.createdAt.toISOString()).toBe("2026-11-10T12:00:00.000Z");
    }
  });
  it("rejects negative price", () => expect(ok(ProductSchema, { ...product(), price: -1 })).toBe(false));
  it("rejects zero price", () => expect(ok(ProductSchema, { ...product(), price: 0 })).toBe(false));
  it("rejects float cents", () => expect(ok(ProductSchema, { ...product(), price: 129.99 })).toBe(false));
  it("rejects negative stock", () => expect(ok(ProductSchema, { ...product(), stock: -1 })).toBe(false));
  it("accepts zero stock", () => expect(ok(ProductSchema, { ...product(), stock: 0 })).toBe(true));
  it("rejects float stock", () => expect(ok(ProductSchema, { ...product(), stock: 1.5 })).toBe(false));
  it("rejects bad slug", () => expect(ok(ProductSchema, { ...product(), slug: "Cabas Jean!" })).toBe(false));
  it("rejects unknown material", () => expect(ok(ProductSchema, { ...product(), material: "soie" })).toBe(false));
  it("rejects unknown badge", () => expect(ok(ProductSchema, { ...product(), badges: ["promo"] })).toBe(false));
  it("accepts empty badges", () => expect(ok(ProductSchema, { ...product(), badges: [] })).toBe(true));
  it("rejects empty imageKeys", () => expect(ok(ProductSchema, { ...product(), imageKeys: [] })).toBe(false));
  it("rejects non-boolean isUnique", () => expect(ok(ProductSchema, { ...product(), isUnique: "yes" })).toBe(false));
  it("rejects invalid date", () => expect(ok(ProductSchema, { ...product(), createdAt: "not-a-date" })).toBe(false));
});

describe("FabricAnalysisSchema", () => {
  it("valid fixture parses", () => expect(ok(FabricAnalysisSchema, analysis())).toBe(true));
  it("accepts all etat values", () => {
    for (const etat of ["excellent", "bon", "use", "abime"]) expect(ok(FabricAnalysisSchema, { ...analysis(), etat })).toBe(true);
  });
  it("accepts confiance bounds 0 and 1", () => {
    expect(ok(FabricAnalysisSchema, { ...analysis(), confiance: 0 })).toBe(true);
    expect(ok(FabricAnalysisSchema, { ...analysis(), confiance: 1 })).toBe(true);
  });
  it("rejects confiance > 1", () => expect(ok(FabricAnalysisSchema, { ...analysis(), confiance: 1.2 })).toBe(false));
  it("rejects confiance < 0", () => expect(ok(FabricAnalysisSchema, { ...analysis(), confiance: -0.1 })).toBe(false));
  it("rejects unknown etat", () => expect(ok(FabricAnalysisSchema, { ...analysis(), etat: "neuf" })).toBe(false));
  it("rejects unknown matiere", () => expect(ok(FabricAnalysisSchema, { ...analysis(), matiere: "soie" })).toBe(false));
  it("rejects empty couleurs", () => expect(ok(FabricAnalysisSchema, { ...analysis(), couleurs: [] })).toBe(false));
  it("rejects negative surface", () => expect(ok(FabricAnalysisSchema, { ...analysis(), surface_cm2: -5 })).toBe(false));
  it("rejects float surface", () => expect(ok(FabricAnalysisSchema, { ...analysis(), surface_cm2: 12.5 })).toBe(false));
  it("accepts zero surface", () => expect(ok(FabricAnalysisSchema, { ...analysis(), surface_cm2: 0 })).toBe(true));
  it("rejects empty raison", () => expect(ok(FabricAnalysisSchema, { ...analysis(), raison: "" })).toBe(false));
  it("rejects non-boolean adapte", () => expect(ok(FabricAnalysisSchema, { ...analysis(), adapte: "oui" })).toBe(false));
});

describe("CustomizationRequestSchema", () => {
  it("valid fixture parses", () => expect(ok(CustomizationRequestSchema, customization())).toBe(true));
  it("coerces createdAt to Date", () => {
    const r = CustomizationRequestSchema.safeParse(customization());
    expect(r.success && r.data.createdAt instanceof Date).toBe(true);
  });
  it("accepts previewUrl and reviewNote strings", () =>
    expect(ok(CustomizationRequestSchema, { ...customization(), previewUrl: "https://x/p.png", reviewNote: "ok" })).toBe(true));
  it("rejects invalid nested analysis", () =>
    expect(ok(CustomizationRequestSchema, { ...customization(), analysis: { ...analysis(), confiance: 2 } })).toBe(false));
  it("rejects zero price", () => expect(ok(CustomizationRequestSchema, { ...customization(), price: 0 })).toBe(false));
  it("rejects float price", () => expect(ok(CustomizationRequestSchema, { ...customization(), price: 149.5 })).toBe(false));
  it("rejects unknown status", () => expect(ok(CustomizationRequestSchema, { ...customization(), status: "draft" })).toBe(false));
  it("rejects missing options.anses", () =>
    expect(ok(CustomizationRequestSchema, { ...customization(), options: { details: [] } })).toBe(false));
});

describe("OrderItemSchema", () => {
  it("valid product item parses", () => expect(ok(OrderItemSchema, productItem())).toBe(true));
  it("valid customization item parses", () => expect(ok(OrderItemSchema, customItem())).toBe(true));
  it("rejects product item without productId", () =>
    expect(ok(OrderItemSchema, { ...productItem(), productId: null })).toBe(false));
  it("rejects customization item without customizationId", () =>
    expect(ok(OrderItemSchema, { ...customItem(), customizationId: null })).toBe(false));
  it("rejects unknown kind", () => expect(ok(OrderItemSchema, { ...productItem(), kind: "gift" })).toBe(false));
  it("rejects quantity 0", () => expect(ok(OrderItemSchema, { ...productItem(), quantity: 0 })).toBe(false));
  it("rejects float quantity", () => expect(ok(OrderItemSchema, { ...productItem(), quantity: 1.5 })).toBe(false));
  it("rejects zero unitPrice", () => expect(ok(OrderItemSchema, { ...productItem(), unitPrice: 0 })).toBe(false));
  it("rejects float unitPrice", () => expect(ok(OrderItemSchema, { ...productItem(), unitPrice: 12.9 })).toBe(false));
});

describe("OrderSchema", () => {
  it("valid fixture parses", () => expect(ok(OrderSchema, order())).toBe(true));
  it("coerces createdAt to Date", () => {
    const r = OrderSchema.safeParse(order());
    expect(r.success && r.data.createdAt instanceof Date).toBe(true);
  });
  it("accepts mixed items and stripeSessionId", () =>
    expect(
      ok(OrderSchema, {
        ...order(),
        items: [productItem(), customItem()],
        subtotal: 27800,
        shipping: 0,
        total: 27800,
        stripeSessionId: "cs_test_123",
        status: "paid",
      }),
    ).toBe(true));
  it("rejects bad email", () => expect(ok(OrderSchema, { ...order(), email: "not-an-email" })).toBe(false));
  it("rejects empty customerName", () => expect(ok(OrderSchema, { ...order(), customerName: "" })).toBe(false));
  it("rejects lowercase country", () => expect(ok(OrderSchema, { ...order(), country: "fr" })).toBe(false));
  it("rejects 3-letter country", () => expect(ok(OrderSchema, { ...order(), country: "FRA" })).toBe(false));
  it("rejects empty items", () => expect(ok(OrderSchema, { ...order(), items: [] })).toBe(false));
  it("rejects invalid nested item", () =>
    expect(ok(OrderSchema, { ...order(), items: [{ ...productItem(), productId: null }] })).toBe(false));
  it("rejects total mismatch", () => expect(ok(OrderSchema, { ...order(), total: 13000 })).toBe(false));
  it("rejects negative shipping", () =>
    expect(ok(OrderSchema, { ...order(), shipping: -590, total: 12310 })).toBe(false));
  it("rejects float subtotal", () =>
    expect(ok(OrderSchema, { ...order(), subtotal: 129.5, total: 719.5 })).toBe(false));
  it("rejects unknown status", () => expect(ok(OrderSchema, { ...order(), status: "refunded" })).toBe(false));
});

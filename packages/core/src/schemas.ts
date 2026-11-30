import { z } from "zod";

/** Matières de tissu reconnues. */
export const MATERIALS = [
  "jean",
  "velours",
  "tweed",
  "daim",
  "lin",
  "coton",
  "simili-cuir",
  "motif",
  "autre",
] as const;
export const MaterialSchema = z.enum(MATERIALS);
export type Material = z.infer<typeof MaterialSchema>;

/** Gammes de tissu (influent sur le prix). */
export const FABRIC_TIERS = ["standard", "rare", "precieux"] as const;
export const FabricTierSchema = z.enum(FABRIC_TIERS);
export type FabricTier = z.infer<typeof FabricTierSchema>;

/** Badges affichables sur un produit. */
export const BADGES = ["nouveaute", "upcycle", "edition-limitee"] as const;
export const BadgeSchema = z.enum(BADGES);
export type Badge = z.infer<typeof BadgeSchema>;

/** Statuts du cycle de vie d'une commande. */
export const ORDER_STATUSES = [
  "pending_payment",
  "paid",
  "awaiting_garment",
  "garment_received",
  "in_production",
  "shipped",
  "delivered",
  "cancelled",
] as const;
export const OrderStatusSchema = z.enum(ORDER_STATUSES);
export type OrderStatus = z.infer<typeof OrderStatusSchema>;

/** Statuts d'une demande de personnalisation. */
export const CUSTOMIZATION_STATUSES = ["pending_review", "approved", "rejected", "ordered"] as const;
export const CustomizationStatusSchema = z.enum(CUSTOMIZATION_STATUSES);
export type CustomizationStatus = z.infer<typeof CustomizationStatusSchema>;

/** Slug en kebab-case (minuscules, chiffres, tirets simples). */
const slugSchema = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
/** Montant strictement positif en centimes entiers. */
const positiveCents = z.number().int().positive();
/** Montant positif ou nul en centimes entiers. */
const nonNegativeCents = z.number().int().nonnegative();

/** Modèle de sac (gabarit de confection). Prix en centimes. */
export const BagModelSchema = z.object({
  id: z.string(),
  slug: slugSchema,
  name: z.string(),
  description: z.string(),
  basePrice: positiveCents,
  sizeCm: z.object({
    w: z.number().positive(),
    h: z.number().positive(),
    d: z.number().positive(),
  }),
  minFabricCm2: z.number().int().positive(),
  handleOptions: z.array(z.string()).nonempty(),
  imageKey: z.string(),
});
export type BagModel = z.infer<typeof BagModelSchema>;

/** Tissu du catalogue, avec son histoire et son origine éventuelle. */
export const FabricSchema = z.object({
  id: z.string(),
  slug: slugSchema,
  name: z.string(),
  material: MaterialSchema,
  tier: FabricTierSchema,
  color: z.string(),
  story: z.string(),
  origin: z.string().nullable(),
});
export type Fabric = z.infer<typeof FabricSchema>;

/** Produit fini vendu en boutique. Prix en centimes. */
export const ProductSchema = z.object({
  id: z.string(),
  slug: slugSchema,
  name: z.string(),
  description: z.string(),
  story: z.string(),
  price: positiveCents,
  material: MaterialSchema,
  fabricId: z.string(),
  bagModelId: z.string(),
  stock: z.number().int().nonnegative(),
  isUnique: z.boolean(),
  badges: z.array(BadgeSchema),
  imageKeys: z.array(z.string()).min(1),
  createdAt: z.coerce.date(),
});
export type Product = z.infer<typeof ProductSchema>;

/** Résultat de l'analyse IA d'un vêtement/tissu envoyé par le client. */
export const FabricAnalysisSchema = z.object({
  adapte: z.boolean(),
  matiere: MaterialSchema,
  couleurs: z.array(z.string()).min(1),
  etat: z.enum(["excellent", "bon", "use", "abime"]),
  defauts: z.array(z.string()),
  surface_cm2: z.number().int().nonnegative(),
  modeles_compatibles: z.array(z.string()),
  raison: z.string().min(1),
  confiance: z.number().min(0).max(1),
  /**
   * Un logo, nom de marque, emblème ou étiquette de marque est visible (zone
   * isolée) : le tissu reste utilisable, mais ces éléments ne doivent JAMAIS
   * figurer sur le sac (droit des marques).
   */
  logo: z.boolean().optional(),
  /**
   * Le motif du tissu est lui-même un signe de marque ou un imprimé protégé
   * (monogramme, toile ou carreaux signature, imprimé de créateur, personnages
   * sous licence) : on ne peut pas en faire un sac sans enlever le motif,
   * donc le vêtement est refusé.
   */
  motif_marque: z.boolean().optional(),
  /** Marque identifiée, si elle est reconnaissable. */
  marque: z.string().max(80).nullable().optional(),
});
export type FabricAnalysis = z.infer<typeof FabricAnalysisSchema>;

/**
 * Règles de marque appliquées à toute analyse : un tissu dont le motif est
 * une marque ou un imprimé protégé est refusé (même si le modèle l'a jugé
 * adapté) ; un simple logo isolé n'empêche pas d'utiliser le reste du tissu.
 */
export function applyBrandRules(a: FabricAnalysis): FabricAnalysis {
  if (!a.motif_marque) return a;
  const brand = a.marque?.trim();
  return {
    ...a,
    adapte: false,
    modeles_compatibles: [],
    raison:
      `The fabric's pattern is itself ${brand ? `a ${brand} ` : "a brand "}signature or protected print, ` +
      "so we can't turn it into a bag without reproducing it. Please try another garment.",
  };
}

/** Demande de sac sur mesure à partir d'un vêtement du client. Prix en centimes. */
export const CustomizationRequestSchema = z.object({
  id: z.string(),
  imageUrl: z.string(),
  analysis: FabricAnalysisSchema,
  previewUrl: z.string().nullable(),
  bagModelId: z.string(),
  options: z.object({
    anses: z.string(),
    details: z.array(z.string()),
    /** Initiales brodées (option « broderie-initiales »). */
    initiales: z.string().optional(),
  }),
  price: positiveCents,
  status: CustomizationStatusSchema,
  reviewNote: z.string().nullable(),
  createdAt: z.coerce.date(),
});
export type CustomizationRequest = z.infer<typeof CustomizationRequestSchema>;

/** Ligne de commande : produit catalogue ou personnalisation (référence obligatoire selon le type). */
export const OrderItemSchema = z
  .object({
    id: z.string(),
    kind: z.enum(["product", "customization"]),
    productId: z.string().nullable(),
    customizationId: z.string().nullable(),
    name: z.string(),
    unitPrice: positiveCents,
    quantity: z.number().int().min(1),
  })
  .refine((i) => i.kind !== "product" || i.productId !== null, {
    message: "productId requis pour un article de type product",
    path: ["productId"],
  })
  .refine((i) => i.kind !== "customization" || i.customizationId !== null, {
    message: "customizationId requis pour un article de type customization",
    path: ["customizationId"],
  });
export type OrderItem = z.infer<typeof OrderItemSchema>;

/** Adresse de livraison saisie par le client (pays : code ISO 3166-1 alpha-2 en majuscules). */
export const ShippingAddressSchema = z.object({
  fullName: z.string().min(1),
  line1: z.string().min(1),
  line2: z.string().optional(),
  city: z.string().min(1),
  postalCode: z.string().min(1),
  country: z.string().regex(/^[A-Z]{2}$/),
});
export type ShippingAddress = z.infer<typeof ShippingAddressSchema>;

/** Modes de livraison proposés. */
export const SHIPPING_METHODS = ["standard", "express"] as const;
export const ShippingMethodSchema = z.enum(SHIPPING_METHODS);
export type ShippingMethod = z.infer<typeof ShippingMethodSchema>;

/** Commande client. Montants en centimes ; total = sous-total + livraison. */
export const OrderSchema = z
  .object({
    id: z.string(),
    email: z.email(),
    customerName: z.string().min(1),
    country: z.string().regex(/^[A-Z]{2}$/),
    items: z.array(OrderItemSchema).min(1),
    subtotal: nonNegativeCents,
    shipping: nonNegativeCents,
    total: nonNegativeCents,
    status: OrderStatusSchema,
    stripeSessionId: z.string().nullable(),
    shippingAddress: ShippingAddressSchema.nullable().default(null),
    shippingMethod: ShippingMethodSchema.default("standard"),
    createdAt: z.coerce.date(),
  })
  .refine((o) => o.total === o.subtotal + o.shipping, {
    message: "total doit être égal à subtotal + shipping",
    path: ["total"],
  });
export type Order = z.infer<typeof OrderSchema>;

/** Rôles de compte utilisateur. */
export const USER_ROLES = ["client", "admin"] as const;
export const UserRoleSchema = z.enum(USER_ROLES);
export type UserRole = z.infer<typeof UserRoleSchema>;

/**
 * Compte utilisateur, tel qu'exposé côté application (jamais le hash du mot
 * de passe : voir `@lf/db/users` côté serveur pour l'accès brut en base).
 */
export const UserSchema = z.object({
  id: z.string(),
  email: z.email(),
  name: z.string().nullable(),
  role: UserRoleSchema,
  createdAt: z.coerce.date(),
});
export type User = z.infer<typeof UserSchema>;

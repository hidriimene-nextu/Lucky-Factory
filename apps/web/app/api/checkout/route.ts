/**
 * POST /api/checkout : crée une commande puis démarre le paiement.
 *
 * - les prix sont toujours relus en base par `createOrder` (ceux du client sont ignorés) ;
 * - sans clé Stripe, le paiement est simulé : la commande passe directement à « paid » ;
 * - avec Stripe, une session Checkout est créée et son identifiant enregistré.
 */
import { z } from "zod";
import { createOrder, OrderError, setStripeSession, updateOrderStatus } from "@lf/db/orders";
import { getStripe } from "../../../lib/stripe";

export const runtime = "nodejs";

/** Schéma du corps de requête accepté. */
const CheckoutBodySchema = z.object({
  items: z
    .array(
      z.object({
        kind: z.enum(["product", "customization"]),
        productId: z.string().optional(),
        customizationId: z.string().optional(),
        quantity: z.number().int().min(1),
      }),
    )
    .min(1),
  customer: z.object({
    email: z.email(),
    name: z.string().trim().min(1),
  }),
  country: z.string().regex(/^[A-Z]{2}$/),
});

/** Statut HTTP et message français associés aux erreurs métier de création. */
const ORDER_ERRORS: Record<string, { status: number; error: string }> = {
  not_found: { status: 404, error: "Article introuvable." },
  invalid: { status: 400, error: "Commande invalide." },
  out_of_stock: { status: 409, error: "Article en rupture de stock." },
};

export async function POST(request: Request): Promise<Response> {
  // Lecture et validation du corps
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return Response.json({ error: "Corps de requête JSON invalide." }, { status: 400 });
  }
  const parsed = CheckoutBodySchema.safeParse(raw);
  if (!parsed.success) {
    return Response.json({ error: "Données de commande invalides." }, { status: 400 });
  }

  try {
    // Création de la commande (prix et stocks relus en base)
    let order;
    try {
      order = await createOrder(parsed.data);
    } catch (err) {
      if (err instanceof OrderError && ORDER_ERRORS[err.code]) {
        const { status, error } = ORDER_ERRORS[err.code];
        return Response.json({ error }, { status });
      }
      throw err;
    }

    const stripe = getStripe();

    // Paiement simulé : pas de clé Stripe configurée
    if (!stripe) {
      await updateOrderStatus(order.id, "paid");
      return Response.json({ orderId: order.id, url: `/commande/${order.id}`, simulated: true });
    }

    // Paiement réel : session Stripe Checkout
    const origin = new URL(request.url).origin;
    const lineItems = order.items.map((item) => ({
      price_data: { currency: "eur", unit_amount: item.unitPrice, product_data: { name: item.name } },
      quantity: item.quantity,
    }));
    if (order.shipping > 0) {
      lineItems.push({
        price_data: { currency: "eur", unit_amount: order.shipping, product_data: { name: "Livraison" } },
        quantity: 1,
      });
    }
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: lineItems,
      metadata: { orderId: order.id },
      customer_email: order.email,
      success_url: `${origin}/commande/${order.id}?paiement=ok`,
      cancel_url: `${origin}/panier`,
    });
    await setStripeSession(order.id, session.id);
    return Response.json({ orderId: order.id, url: session.url, simulated: false });
  } catch (err) {
    // Erreur inattendue
    console.error("[checkout]", err);
    return Response.json({ error: "Erreur interne lors du paiement." }, { status: 500 });
  }
}

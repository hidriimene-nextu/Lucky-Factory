/**
 * POST /api/stripe-webhook : reçoit les événements Stripe.
 *
 * - le corps brut est lu tel quel (`req.text()`) pour vérifier la signature ;
 * - sans `STRIPE_WEBHOOK_SECRET` ou `STRIPE_SECRET_KEY`, le webhook est désactivé (503) ;
 * - `checkout.session.completed` fait passer la commande de « pending_payment » à « paid » ;
 * - le traitement est idempotent : un événement rejoué ne modifie rien ;
 * - les autres événements et les commandes inconnues sont acquittés et ignorés.
 */
import type Stripe from "stripe";
import { getOrder, OrderError, updateOrderStatus } from "@lf/db/orders";
import { getStripe } from "../../../lib/stripe";

export const runtime = "nodejs";

/** Réponse JSON utilitaire. */
function json(body: unknown, status = 200): Response {
  return Response.json(body, { status });
}

export async function POST(req: Request): Promise<Response> {
  const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  const stripe = getStripe();
  if (!secret || !stripe) {
    return json({ error: "Stripe webhook is not configured." }, 503);
  }

  // Corps brut indispensable : toute transformation invaliderait la signature.
  const payload = await req.text();
  const signature = req.headers.get("stripe-signature");
  if (!signature) {
    return json({ error: "Missing Stripe signature." }, 400);
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(payload, signature, secret);
  } catch {
    return json({ error: "Invalid Stripe signature." }, 400);
  }

  if (event.type !== "checkout.session.completed") {
    return json({ received: true, ignored: true });
  }

  const session = event.data.object as Stripe.Checkout.Session;
  const orderId = session.metadata?.orderId;
  if (!orderId) {
    return json({ received: true, ignored: true });
  }

  const order = await getOrder(orderId);
  if (!order) {
    return json({ received: true, ignored: true });
  }

  // Idempotence : seule une commande en attente de paiement est modifiée.
  if (order.status !== "pending_payment") {
    return json({ received: true });
  }

  try {
    await updateOrderStatus(order.id, "paid");
  } catch (err) {
    if (err instanceof OrderError) {
      if (err.code === "not_found") {
        return json({ received: true, ignored: true });
      }
      if (err.code === "invalid_transition") {
        // Modification concurrente (ex. événement rejoué en parallèle) : rien à refaire.
        return json({ received: true });
      }
    }
    throw err;
  }

  return json({ received: true });
}

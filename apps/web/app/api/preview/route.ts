import { z } from "zod";
import { getBagModelById } from "@lf/db/catalog";
import { generatePreview, PREVIEW_COLORS } from "@lf/ai/preview";
import { computeCustomPrice } from "@lf/core/pricing";
import { FabricTierSchema } from "@lf/core/schemas";
import { getImage } from "../../../lib/images";
import { allowGuestOnce } from "../../../lib/require-user";
import { persistImage } from "../../../lib/image-store";

// Exécution côté Node (accès base de données et appels Replicate).
export const runtime = "nodejs";

/** Schéma du corps de la requête d'aperçu. */
const PreviewBodySchema = z.object({
  imageUrl: z.string().min(1, "Image URL is required."),
  bagModelId: z.string().uuid("Invalid bag model ID."),
  options: z.object({
    anses: z.string().min(1, "Handle type is required."),
    details: z.array(z.string()),
    /** Initiales à broder (1 à 3 lettres), requises avec l'option « broderie-initiales ». */
    initiales: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z]{1,3}$/, "Initials must be 1 to 3 letters.")
      .optional(),
    color: z
      .enum(PREVIEW_COLORS, { message: `Unknown colour. Allowed values: ${PREVIEW_COLORS.join(", ")}.` })
      .optional(),
  }),
  fabricTier: FabricTierSchema.optional(),
  /** Résumé de l'analyse : si des logos ont été repérés, le sac est rendu en matière unie. */
  fabric: z
    .object({
      logo: z.boolean().optional(),
      matiere: z.string().max(40).optional(),
      couleurs: z.array(z.string().max(40)).max(6).optional(),
    })
    .optional(),
});

/**
 * Traduit en anglais une erreur de calcul de prix (les messages de
 * `computeCustomPrice` sont en français).
 */
function pricingErrorMessage(
  err: unknown,
  options: { anses: string; details: string[] },
  fabricTier: string,
): string {
  const msg = err instanceof Error ? err.message : "";
  if (msg.startsWith("Anses")) return `Handle not available for this model: "${options.anses}".`;
  if (msg.startsWith("Gamme")) return `Unknown fabric tier: "${fabricTier}".`;
  if (msg.startsWith("Détail")) {
    const m = /«\s*(.*?)\s*»/.exec(msg);
    return m ? `Unknown customization detail: "${m[1]}".` : "Unknown customization detail.";
  }
  return "Invalid customization.";
}

/** Réponse JSON d'erreur. */
function errorResponse(status: number, error: string): Response {
  return Response.json({ error }, { status });
}

/**
 * POST /api/preview : calcule le prix et génère l'aperçu du sac personnalisé.
 */
export async function POST(request: Request): Promise<Response> {
  // Visiteurs : un aperçu gratuit ; comptes connectés : aperçus plafonnés par heure.
  const auth = await allowGuestOnce(request, {
    userKind: "preview_user",
    userPerHour: 40,
    guestKind: "preview_guest",
    guestPerDay: 1,
    guestMessage:
      "You've used your free preview. Sign in or create a free account to generate more versions of your bag.",
  });
  if ("response" in auth) return auth.response;

  // Lecture du corps JSON.
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return errorResponse(400, "Invalid JSON request body.");
  }

  // Validation du corps.
  const parsed = PreviewBodySchema.safeParse(raw);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "Invalid request.";
    return errorResponse(400, `Invalid request: ${message}`);
  }
  const { imageUrl, bagModelId, options, fabricTier = "standard", fabric } = parsed.data;
  if (options.details.includes("broderie-initiales") && !options.initiales) {
    return errorResponse(400, "Invalid request: enter the initials to embroider (1 to 3 letters).");
  }

  try {
    const model = await getBagModelById(bagModelId);
    if (!model) return errorResponse(404, "Bag model not found.");

    // Calcul du prix : anses ou détail invalide -> 400.
    let price: number;
    try {
      price = computeCustomPrice(model, fabricTier, options);
    } catch (err) {
      return errorResponse(400, pricingErrorMessage(err, options, fabricTier));
    }

    const result = await generatePreview(imageUrl, model, {
      anses: options.anses,
      details: options.details,
      initiales: options.details.includes("broderie-initiales") ? options.initiales : undefined,
      fabric: fabric ? { material: fabric.matiere, colors: fabric.couleurs } : undefined,
      ...(fabric?.logo ? { plainFabric: { material: fabric.matiere, colors: fabric.couleurs } } : {}),
    });
    // En mode simulé, on renvoie l'image statique du modèle. Sinon, l'aperçu est
    // copié dans notre stockage : le lien du service d'IA expire en ~1 heure.
    const url = result.mock ? getImage(`model-${model.slug}`).src : await persistImage(result.url, "preview");

    await auth.commit(); // l'essai gratuit n'est consommé qu'en cas de succès
    return Response.json({ url, price, mock: result.mock, prompt: result.prompt }, { status: 200 });
  } catch (err) {
    console.error("[api/preview] échec de la génération de l'aperçu", err);
    return errorResponse(502, "Preview generation failed. Please try again.");
  }
}

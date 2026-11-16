import { z } from "zod";
import { getBagModelById } from "@lf/db/catalog";
import { generatePreview } from "@lf/ai/preview";
import { computeCustomPrice } from "@lf/core/pricing";
import { FabricTierSchema } from "@lf/core/schemas";
import { getImage } from "../../../lib/images";

// Exécution côté Node (accès base de données et appels Replicate).
export const runtime = "nodejs";

/** Schéma du corps de la requête d'aperçu. */
const PreviewBodySchema = z.object({
  imageUrl: z.string().min(1, "L'URL de l'image est requise."),
  bagModelId: z.string().uuid("Identifiant de modèle invalide."),
  options: z.object({
    anses: z.string().min(1, "Le type d'anses est requis."),
    details: z.array(z.string()),
  }),
  fabricTier: FabricTierSchema.optional(),
});

/** Réponse JSON d'erreur. */
function errorResponse(status: number, error: string): Response {
  return Response.json({ error }, { status });
}

/**
 * POST /api/preview : calcule le prix et génère l'aperçu du sac personnalisé.
 */
export async function POST(request: Request): Promise<Response> {
  // Lecture du corps JSON.
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return errorResponse(400, "Corps de requête JSON invalide.");
  }

  // Validation du corps.
  const parsed = PreviewBodySchema.safeParse(raw);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "Requête invalide.";
    return errorResponse(400, `Requête invalide : ${message}`);
  }
  const { imageUrl, bagModelId, options, fabricTier = "standard" } = parsed.data;

  try {
    const model = await getBagModelById(bagModelId);
    if (!model) return errorResponse(404, "Modèle de sac introuvable.");

    // Calcul du prix : anses ou détail invalide -> 400.
    let price: number;
    try {
      price = computeCustomPrice(model, fabricTier, options);
    } catch (err) {
      return errorResponse(400, err instanceof Error ? err.message : "Personnalisation invalide.");
    }

    const result = await generatePreview(imageUrl, model, options);
    // En mode simulé, on renvoie l'image statique du modèle.
    const url = result.mock ? getImage(`model-${model.slug}`).src : result.url;

    return Response.json({ url, price, mock: result.mock, prompt: result.prompt }, { status: 200 });
  } catch (err) {
    console.error("[api/preview] échec de la génération de l'aperçu", err);
    return errorResponse(502, "La génération de l'aperçu a échoué. Veuillez réessayer.");
  }
}

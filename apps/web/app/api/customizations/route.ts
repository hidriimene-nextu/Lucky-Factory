/**
 * POST /api/customizations — enregistre une demande de sac sur mesure.
 *
 * Le prix envoyé par le client est ignoré : il est toujours recalculé côté
 * serveur à partir du modèle, de la gamme de tissu et des options choisies.
 */
import { z } from "zod";
import { getBagModelById } from "@lf/db/catalog";
import { CustomizationError, createCustomizationRequest } from "@lf/db/customizations";
import { computeCustomPrice } from "@lf/core/pricing";
import { FabricAnalysisSchema, FabricTierSchema } from "@lf/core/schemas";
import { requireUser } from "../../../lib/require-user";
import { persistImage } from "../../../lib/image-store";

export const runtime = "nodejs";

/** Format souple d'un UUID (évite une erreur SQL sur un identifiant mal formé). */
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Corps attendu de la requête. Le champ `price` éventuel est accepté mais ignoré. */
const BodySchema = z.object({
  imageUrl: z.string().min(1),
  analysis: FabricAnalysisSchema,
  previewUrl: z.string().nullable(),
  bagModelId: z.string().regex(UUID_RE, "Invalid bag model ID"),
  options: z.object({
    anses: z.string().min(1),
    details: z.array(z.string()),
    /** Initiales à broder (1 à 3 lettres), requises avec l'option « broderie-initiales ». */
    initiales: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z]{1,3}$/, "Initials must be 1 to 3 letters.")
      .optional(),
  }),
  fabricTier: FabricTierSchema.optional(),
  price: z.unknown().optional(),
});

/** Réponse JSON d'erreur. */
function error(status: number, message: string): Response {
  return Response.json({ error: message }, { status });
}

export async function POST(request: Request): Promise<Response> {
  // Réservé aux comptes connectés : chaque création appartient à un compte.
  const auth = await requireUser(request);
  if ("response" in auth) return auth.response;

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return error(400, "Invalid JSON request body.");
  }

  const parsed = BodySchema.safeParse(raw);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    const where = first?.path.length ? ` (field: ${first.path.join(".")})` : "";
    return error(400, `Invalid request body${where}.`);
  }
  const body = parsed.data;

  // Tissu jugé inadapté par l'analyse : on refuse sans rien enregistrer.
  if (!body.analysis.adapte) {
    return error(
      422,
      "Sorry, this fabric is not suitable for making a bag. Please try another garment.",
    );
  }

  if (body.options.details.includes("broderie-initiales") && !body.options.initiales) {
    return error(400, "Enter the initials to embroider (1 to 3 letters).");
  }

  try {
    const model = await getBagModelById(body.bagModelId);
    if (!model) return error(404, "Bag model not found.");

    // Prix recalculé côté serveur (anses ou détail invalide -> 400).
    let price: number;
    try {
      price = computeCustomPrice(model, body.fabricTier ?? "standard", body.options);
    } catch (err) {
      // Les messages de @lf/core sont en français : on renvoie notre propre message.
      return error(
        400,
        "Invalid customization options: the selected handles or details are not available for this bag model.",
      );
    }

    // Photo du vêtement et aperçu stockés durablement (visibles plus tard par le
    // client dans ses créations et ses commandes, et par l'atelier).
    const [imageUrl, previewUrl] = await Promise.all([
      persistImage(body.imageUrl, "garment"),
      body.previewUrl ? persistImage(body.previewUrl, "preview") : Promise.resolve(null),
    ]);

    const created = await createCustomizationRequest({
      imageUrl,
      analysis: body.analysis,
      previewUrl,
      bagModelId: model.id,
      options: {
        anses: body.options.anses,
        details: body.options.details,
        ...(body.options.details.includes("broderie-initiales") && body.options.initiales
          ? { initiales: body.options.initiales }
          : {}),
      },
      price,
      // Rattache la demande au compte connecté (affichée dans « My creations »).
      userId: auth.userId,
    });

    return Response.json(
      {
        id: created.id,
        price: created.price,
        name: `Custom bag – ${model.name}`,
        status: created.status,
        previewUrl: created.previewUrl,
      },
      { status: 201 },
    );
  } catch (err) {
    if (err instanceof CustomizationError) {
      if (err.code === "not_found") return error(404, "Bag model not found.");
      if (err.code === "invalid") return error(400, "Invalid customization request.");
      return error(409, "This customization request conflicts with its current state.");
    }
    console.error("Erreur lors de la création de la demande de personnalisation", err);
    return error(500, "Internal server error.");
  }
}

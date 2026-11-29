import sharp from "sharp";
import { analyzeFabric, AnalysisError } from "@lf/ai/analyze";
import { allowGuestOnce } from "../../../lib/require-user";

// sharp nécessite le runtime Node.js (pas l'Edge runtime).
export const runtime = "nodejs";

/** Types MIME acceptés pour la photo du vêtement. */
const ACCEPTED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

/** Taille maximale du fichier envoyé : 8 Mo. */
const MAX_BYTES = 8 * 1024 * 1024;

/** Longueur maximale du plus grand côté après redimensionnement. */
const MAX_SIDE = 1200;

/** Qualité de compression WebP. */
const WEBP_QUALITY = 82;

/** Réponse JSON d'erreur. */
function jsonError(error: string, status: number): Response {
  return Response.json({ error }, { status });
}

/**
 * POST /api/analyze
 * Reçoit une photo (champ multipart « image »), la normalise en WebP
 * puis lance l'analyse IA du tissu.
 */
export async function POST(req: Request): Promise<Response> {
  // Visiteurs : quelques analyses gratuites par jour (le temps de trouver un
  // vêtement adapté) ; comptes connectés : analyses plafonnées par heure.
  const auth = await allowGuestOnce(req, {
    userKind: "analyze_user",
    userPerHour: 30,
    guestKind: "analyze_guest",
    guestPerDay: 3,
    guestMessage: "You've reached the number of free analyses for today. Sign in or create a free account to continue.",
  });
  if ("response" in auth) return auth.response;
  try {
    // Lecture du formulaire multipart.
    let formData: FormData;
    try {
      formData = await req.formData();
    } catch {
      return jsonError("Invalid request: a multipart form is expected.", 400);
    }

    const file = formData.get("image");
    if (!file || typeof file === "string") {
      return jsonError("No image received: the \"image\" field is required.", 400);
    }

    // Vérification du format.
    if (!ACCEPTED_TYPES.has(file.type)) {
      return jsonError("Unsupported format: please upload a JPEG, PNG or WebP image.", 400);
    }

    // Vérification de la taille.
    if (file.size > MAX_BYTES) {
      return jsonError("Image too large: the maximum size is 8 MB.", 400);
    }

    // Normalisation : orientation EXIF, redimensionnement, conversion WebP.
    let webp: Buffer;
    try {
      const input = Buffer.from(await file.arrayBuffer());
      webp = await sharp(input)
        .rotate()
        .resize({ width: MAX_SIDE, height: MAX_SIDE, fit: "inside", withoutEnlargement: true })
        .webp({ quality: WEBP_QUALITY })
        .toBuffer();
    } catch {
      return jsonError("Unreadable image: the file is corrupted or is not a valid image.", 400);
    }

    const imageUrl = `data:image/webp;base64,${webp.toString("base64")}`;

    // Analyse IA du tissu.
    const analysis = await analyzeFabric(imageUrl);
    await auth.commit(); // l'essai gratuit n'est consommé qu'en cas de succès
    return Response.json({ analysis, imageUrl }, { status: 200 });
  } catch (err) {
    if (err instanceof AnalysisError) {
      // Journalisé même ici : le message et la cause ne contiennent jamais
      // le jeton Replicate (ReplicateError l'assainit systématiquement), donc
      // rien de sensible n'est exposé dans les logs serveur.
      console.error("[api/analyze] échec de l'analyse", err.message, err.cause ?? "");
      return jsonError("Image analysis failed. Please try again with another photo.", 422);
    }
    // Erreur inattendue : on journalise côté serveur sans exposer de détails.
    console.error("[api/analyze] erreur inattendue", err);
    return jsonError("An internal error occurred. Please try again.", 500);
  }
}

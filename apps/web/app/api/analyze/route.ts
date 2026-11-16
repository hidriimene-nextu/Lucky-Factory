import sharp from "sharp";
import { analyzeFabric, AnalysisError } from "@lf/ai/analyze";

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
  try {
    // Lecture du formulaire multipart.
    let formData: FormData;
    try {
      formData = await req.formData();
    } catch {
      return jsonError("Requête invalide : un formulaire multipart est attendu.", 400);
    }

    const file = formData.get("image");
    if (!file || typeof file === "string") {
      return jsonError("Aucune image reçue : le champ « image » est requis.", 400);
    }

    // Vérification du format.
    if (!ACCEPTED_TYPES.has(file.type)) {
      return jsonError("Format non pris en charge : seules les images JPEG, PNG et WebP sont acceptées.", 400);
    }

    // Vérification de la taille.
    if (file.size > MAX_BYTES) {
      return jsonError("Image trop volumineuse : la taille maximale est de 8 Mo.", 400);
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
      return jsonError("Image illisible : le fichier est corrompu ou n'est pas une image valide.", 400);
    }

    const imageUrl = `data:image/webp;base64,${webp.toString("base64")}`;

    // Analyse IA du tissu.
    const analysis = await analyzeFabric(imageUrl);
    return Response.json({ analysis, imageUrl }, { status: 200 });
  } catch (err) {
    if (err instanceof AnalysisError) {
      return jsonError(`L'analyse de l'image a échoué : ${err.message}`, 422);
    }
    // Erreur inattendue : on journalise côté serveur sans exposer de détails.
    console.error("[api/analyze] erreur inattendue", err);
    return jsonError("Une erreur interne est survenue. Veuillez réessayer.", 500);
  }
}

import type { BagModel } from "@lf/core/schemas";
import { isMockMode, runModel } from "@lf/ai/replicate";

/** Environnement minimal : un dictionnaire de variables. */
type Env = Record<string, string | undefined>;

/** Signature d'une fonction d'exécution de modèle (compatible avec `runModel`). */
export type RunFn = (model: string, input: unknown, opts: { env: Env }) => Promise<unknown>;

/**
 * Modèle Replicate d'édition d'image utilisé par défaut (`owner/name`).
 * Il accepte une image d'entrée (`input_image`) et une consigne textuelle.
 * Surchargeable via `REPLICATE_IMAGE_MODEL` ou l'option `model`.
 */
export const DEFAULT_IMAGE_MODEL = "black-forest-labs/flux-kontext-pro";

/** Erreur levée lorsque la génération d'aperçu échoue (appel en erreur ou sortie invalide). */
export class PreviewError extends Error {
  /** Cause d'origine éventuelle. */
  override cause?: unknown;

  constructor(message: string, cause?: unknown) {
    super(message);
    this.name = "PreviewError";
    if (cause !== undefined) this.cause = cause;
  }
}

/** Modèle de sac minimal requis pour construire l'aperçu. */
export type PreviewBagModel = Pick<BagModel, "slug" | "name">;

/** Couleurs d'accent proposées pour l'aperçu. */
export const PREVIEW_COLORS = ["denim", "powder-blue", "ivory", "lilac", "silver"] as const;

/** Couleur d'accent de l'aperçu. */
export type PreviewColor = (typeof PREVIEW_COLORS)[number];

/** Libellés anglais lisibles des couleurs d'accent. */
const PREVIEW_COLOR_NAMES: Record<PreviewColor, string> = {
  denim: "denim",
  "powder-blue": "powder blue",
  ivory: "ivory",
  lilac: "lilac",
  silver: "silver",
};

/** Personnalisation choisie par le client pour l'aperçu. */
export interface PreviewCustomization {
  /** Type d'anse (ex. « chain strap »). */
  anses: string;
  /** Détails de finition (fermeture, poches, broderie…). */
  details: string[];
  /** Libellé facultatif décrivant le tissu (ex. « denim jacket »). */
  fabricLabel?: string;
  /** Couleur d'accent facultative. */
  color?: PreviewColor;
}

/** Options de `generatePreview`. */
export interface GeneratePreviewOptions {
  /** Environnement à consulter (défaut : `process.env`). */
  env?: Env;
  /** Modèle d'image à utiliser (prioritaire sur l'environnement). */
  model?: string;
  /** Fonction d'exécution injectable (défaut : `runModel`). */
  run?: RunFn;
}

/** Résultat de `generatePreview`. */
export interface PreviewResult {
  /** URL de l'image générée (ou image statique en mode simulé). */
  url: string;
  /** Consigne envoyée au modèle. */
  prompt: string;
  /** `true` si l'aperçu provient du mode simulé. */
  mock: boolean;
}

/**
 * Description invariante de la silhouette : tous les sacs Lucky Factory
 * partagent cette même forme (voir la suppression du choix de modèle dans
 * "Create your bag" — CustomizeWizard.tsx), donc chaque aperçu généré doit
 * toujours représenter ce même style de base, seuls le tissu (depuis la
 * photo du vêtement), les anses et les détails choisis changeant.
 */
const BAG_SHAPE_DESCRIPTION =
  "Y2K-style crescent hobo shoulder bag, centered, front view. Half-moon / croissant silhouette with a " +
  "deep U-shaped scooped top opening. Flat smooth central front panel in a soft trapezoid shape, framed " +
  "by heavily ruched, gathered side panels that form thick scalloped ruffles along both curved edges. " +
  "Scattered tiny metal micro-studs sprinkled randomly across the front panel and along the top seam. " +
  "Visible fine topstitching and clean piping along the edges.";

/** Rendu/mise en scène invariante (arrière-plan, lumière, cadrage). */
const STUDIO_STYLE_DIRECTION =
  "Plain seamless grey-mauve studio backdrop, soft diffused lighting, subtle reflective floor with a soft " +
  "shadow beneath the bag, high detail, sharp focus, realistic textures, luxury e-commerce photography, " +
  "4:5 aspect ratio.";

/**
 * Construit la consigne (en anglais) de photographie produit envoyée
 * au modèle d'édition d'image. La silhouette et la mise en scène restent
 * toujours identiques (BAG_SHAPE_DESCRIPTION / STUDIO_STYLE_DIRECTION) ;
 * seuls le tissu, les anses, les détails et la couleur d'accent varient
 * selon la personnalisation du client.
 */
export function buildPreviewPrompt(
  model: PreviewBagModel,
  options: PreviewCustomization,
): string {
  const parts: string[] = [
    `Studio product photo of the "${model.name}" bag, made entirely from the fabric shown in the input image.`,
    BAG_SHAPE_DESCRIPTION,
  ];
  const label = options.fabricLabel?.trim();
  if (label) parts.push(`Material: an upcycled ${label}; keep its exact texture, color and pattern.`);
  else parts.push("Material: keep the exact texture, color and pattern of the fabric shown in the input image.");
  // Pas de champ "finition du métal" dans la personnalisation aujourd'hui :
  // argenté par défaut (cohérent avec les anneaux/rivets décrits ci-dessus).
  parts.push(`Handle: ${options.anses}, attached with round metal O-rings, in silver finish hardware.`);
  const details = options.details.map((d) => d.trim()).filter(Boolean);
  if (details.length > 0) parts.push(`Details: ${details.join(", ")}.`);
  if (options.color) {
    const colorName = PREVIEW_COLOR_NAMES[options.color] ?? options.color.replace(/-/g, " ");
    parts.push(`Main colour accent: ${colorName}.`);
  }
  parts.push(STUDIO_STYLE_DIRECTION);
  return parts.join(" ");
}

/** Indique si une valeur est une URL http(s) absolue. */
function isHttpUrl(value: string): boolean {
  try {
    const u = new URL(value);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Normalise la sortie du modèle en chaîne : chaîne brute, premier élément
 * d'un tableau, ou objet exposant `url` (chaîne ou fonction renvoyant chaîne/URL).
 */
function outputToUrl(output: unknown): string | undefined {
  let value: unknown = output;
  if (Array.isArray(value)) value = value[0];
  if (typeof value === "string") return value;
  if (value != null && typeof value === "object" && "url" in value) {
    let url: unknown = (value as { url: unknown }).url;
    if (typeof url === "function") url = (url as () => unknown).call(value);
    if (typeof url === "string") return url;
    if (url instanceof URL) return url.href;
  }
  return undefined;
}

/**
 * Génère un aperçu du sac personnalisé à partir de la photo du vêtement.
 * En mode simulé (pas de jeton Replicate), renvoie une image statique
 * sans appeler le modèle.
 */
export async function generatePreview(
  image: string,
  model: PreviewBagModel,
  options: PreviewCustomization,
  opts: GeneratePreviewOptions = {},
): Promise<PreviewResult> {
  const env = opts.env ?? process.env;
  const prompt = buildPreviewPrompt(model, options);

  if (isMockMode(env)) {
    return { url: `/generated/model-${model.slug}.webp`, prompt, mock: true };
  }

  // `||` et non `??` : une variable d'env vide ("REPLICATE_IMAGE_MODEL=" sans
  // valeur) doit aussi retomber sur le défaut plutôt que d'être envoyée telle
  // quelle à Replicate (404 garanti : URL avec un segment de modèle vide).
  const modelId = opts.model || env.REPLICATE_IMAGE_MODEL || DEFAULT_IMAGE_MODEL;
  const run: RunFn = opts.run ?? ((m, input, o) => runModel(m, input, o));

  let output: unknown;
  let url: string | undefined;
  try {
    output = await run(
      modelId,
      // "webp" n'est pas accepté par flux-kontext-pro (422 : output_format
      // doit être "jpg" ou "png").
      { prompt, input_image: image, aspect_ratio: "4:5", output_format: "png" },
      { env },
    );
    url = outputToUrl(output);
  } catch (err) {
    throw new PreviewError("La génération de l'aperçu a échoué.", err);
  }

  if (!url || !isHttpUrl(url)) {
    throw new PreviewError("Sortie du modèle d'image invalide : URL http(s) attendue.");
  }
  return { url, prompt, mock: false };
}

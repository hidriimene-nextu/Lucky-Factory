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
 * Construit la consigne (en anglais) de photographie produit envoyée
 * au modèle d'édition d'image.
 */
export function buildPreviewPrompt(
  model: PreviewBagModel,
  options: PreviewCustomization,
): string {
  const parts: string[] = [
    `Professional product photography of a premium handbag "${model.name}" made entirely from the fabric shown in the input image.`,
  ];
  const label = options.fabricLabel?.trim();
  if (label) parts.push(`The fabric comes from an upcycled ${label}; keep its exact texture, color and pattern.`);
  else parts.push("Keep the exact texture, color and pattern of the fabric.");
  parts.push(`Handle: ${options.anses}.`);
  const details = options.details.map((d) => d.trim()).filter(Boolean);
  if (details.length > 0) parts.push(`Details: ${details.join(", ")}.`);
  if (options.color) {
    const colorName = PREVIEW_COLOR_NAMES[options.color] ?? options.color.replace(/-/g, " ");
    parts.push(`Main colour accent: ${colorName}.`);
  }
  parts.push(
    "Soft lilac studio background with chrome Y2K accents, realistic stitching and construction, sharp focus, high-end e-commerce look, 4:5 aspect ratio.",
  );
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

import type { BagModel } from "@lf/core/schemas";
import { isMockMode, runModel } from "@lf/ai/replicate";
import { REFERENCE_BAG_IMAGE } from "./reference-bag";

/** Environnement minimal : un dictionnaire de variables. */
type Env = Record<string, string | undefined>;

/** Signature d'une fonction d'exécution de modèle (compatible avec `runModel`). */
export type RunFn = (model: string, input: unknown, opts: { env: Env }) => Promise<unknown>;

/**
 * Modèle Replicate utilisé par défaut (`owner/name`) : Google Nano Banana
 * (Gemini 2.5 Flash Image), qui accepte PLUSIEURS images de référence
 * (`image_input`). On lui donne la photo de référence de notre silhouette ET
 * la photo du vêtement : la forme du sac reste ainsi toujours la même.
 * (Flux Kontext, utilisé avant, ne prend qu'une image : il « retouchait » la
 * photo du vêtement et la forme du sac changeait à chaque fois.)
 * Surchargeable via `REPLICATE_IMAGE_MODEL` ou l'option `model`.
 */
export const DEFAULT_IMAGE_MODEL = "google/nano-banana";

/** Le modèle accepte-t-il plusieurs images (`image_input`) ? */
function isMultiImageModel(modelId: string): boolean {
  return /nano-banana|seedream|gemini/i.test(modelId);
}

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
  /**
   * Le vêtement porte des logos/écussons (repérés à l'analyse) : le sac doit
   * être rendu dans la matière unie du vêtement, sans aucun graphisme.
   */
  plainFabric?: { material?: string; colors?: string[] };
}

/** Matières de l'analyse → anglais (pour décrire la surface unie). */
const MATERIAL_NAMES: Record<string, string> = {
  jean: "denim",
  velours: "velvet",
  tweed: "tweed",
  daim: "suede",
  lin: "linen",
  coton: "cotton",
  "simili-cuir": "faux leather",
  motif: "fabric",
  autre: "fabric",
};

/** Consigne commune : on ne transfère jamais les graphismes du vêtement. */
const NO_BRANDING_RULE =
  "Ignore every graphic applied on top of the garment: logos, emblems, badges, patches, sponsor prints, brand " +
  "names, lettering, numbers and racing or contrast stripes must NOT appear anywhere on the bag. Where they " +
  "were, continue the plain base fabric seamlessly.";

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
 * partagent cette même forme (celle de la photo de référence), seuls le
 * tissu (depuis la photo du vêtement), les anses et les finitions changent.
 */
const BAG_SHAPE_DESCRIPTION =
  "Y2K-style crescent hobo shoulder bag, centered, front view. Half-moon / croissant silhouette with a " +
  "deep U-shaped scooped top opening finished with a rolled, piped and studded rim. Smooth central front " +
  "panel, framed by heavily ruched, gathered side panels that form thick scalloped ruffles along both curved " +
  "edges, the bag body wider than it is tall. Small metal micro-studs scattered across the front panel and " +
  "along the top rim. Fine topstitching along the edges.";

/** Rendu/mise en scène invariante (arrière-plan, lumière, cadrage). */
const STUDIO_STYLE_DIRECTION =
  "Plain seamless grey-mauve studio backdrop, soft diffused lighting, soft shadow beneath the bag, the whole " +
  "bag visible with margin around it, high detail, sharp focus, photorealistic textures, luxury e-commerce " +
  "photography, 4:5 aspect ratio. No people, no hands, no text, no logo, no watermark.";

/** Anses : identifiant interne → description pour le modèle d'image. */
const HANDLE_PROMPTS: Record<string, string> = {
  courte: "a single short shoulder strap in the same fabric, with an adjustable buckle tab, attached with metal rings, exactly like the reference bag",
  longue: "a single longer shoulder strap in the same fabric, attached with metal rings",
  bandouliere: "a long adjustable crossbody strap in the same fabric, attached with metal rings",
  chaine: "a silver metal chain shoulder strap",
  chainette: "a fine silver chain shoulder strap",
};

/** Finitions : identifiant interne → description visible (ou rien si invisible). */
const DETAIL_PROMPTS: Record<string, string | null> = {
  "doublure-satin": "a glimpse of glossy satin lining at the opening",
  clous: "extra silver studs",
  "broderie-initiales": "small embroidered initials on the front panel",
  "chaine-argent": "a decorative silver chain draped on the front",
  "poche-interieure": null, // poche intérieure : invisible sur une vue de face
};

function handlePrompt(anses: string): string {
  return HANDLE_PROMPTS[anses] ?? anses;
}

function detailPrompts(details: string[]): string[] {
  return details
    .map((d) => d.trim())
    .filter(Boolean)
    .map((d) => (d in DETAIL_PROMPTS ? DETAIL_PROMPTS[d] : d))
    .filter((d): d is string => Boolean(d));
}

/** Ligne « Material » : surface unie décrite explicitement si le vêtement porte des logos. */
function materialLine(label: string | undefined, plain: PreviewCustomization["plainFabric"]): string {
  if (plain) {
    const colors = (plain.colors ?? []).map((c) => c.trim()).filter(Boolean).slice(0, 2).join(" and ");
    const material = MATERIAL_NAMES[plain.material ?? ""] ?? "fabric";
    return (
      `Material: plain, solid ${colors ? `${colors} ` : ""}${material} taken from the garment, completely clean: ` +
      "no print, no graphic, no text, no stripe, no badge on any part of the bag."
    );
  }
  return label
    ? `Material: an upcycled ${label}; keep its exact texture and color.`
    : "Material: keep the exact texture and color of the base fabric shown in the input image.";
}

/**
 * Construit la consigne (en anglais) envoyée au modèle d'image. Elle décrit
 * le rôle de chaque image : la 1re (référence) donne la FORME exacte du sac,
 * la 2de (le vêtement du client, « input image ») donne la MATIÈRE.
 */
export function buildPreviewPrompt(
  model: PreviewBagModel,
  options: PreviewCustomization,
): string {
  const label = options.fabricLabel?.trim();
  const parts: string[] = [
    `Studio product photo of the "${model.name}" bag.`,
    "Image 1 is the reference bag: reproduce exactly its shape, proportions, construction, ruched sides, strap " +
      "attachment and stud placement. Do not copy its black leather colour or material.",
    "Image 2 is the customer's garment (the input image): make the entire bag (front panel, ruched sides, rim " +
      "and strap) from this garment's base fabric only, keeping its exact colour, texture and wash, and its " +
      "all-over woven or printed pattern if the whole fabric is patterned (plaid, floral, check...). Do not show " +
      "the garment itself.",
    // Droit des marques : aucun logo du vêtement ne doit se retrouver sur le sac.
    NO_BRANDING_RULE,
    BAG_SHAPE_DESCRIPTION,
    materialLine(label, options.plainFabric),
    `Handle: ${handlePrompt(options.anses)}, in silver finish hardware.`,
  ];
  const details = detailPrompts(options.details);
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
    if (isMultiImageModel(modelId)) {
      // Référence de la silhouette en 1er, vêtement du client en 2nd (cf. consigne).
      const input = {
        prompt,
        image_input: [REFERENCE_BAG_IMAGE, image],
        aspect_ratio: "4:5",
        output_format: "png",
      };
      try {
        output = await run(modelId, input, { env });
      } catch (err) {
        // Format d'image refusé par une version du modèle : on réessaie au format par défaut.
        if (!/aspect_ratio|422|invalid/i.test(String((err as Error)?.message ?? err))) throw err;
        const { aspect_ratio: _ignored, ...rest } = input;
        output = await run(modelId, rest, { env });
      }
    } else {
      // Modèles à image unique (ex. flux-kontext-pro) : le vêtement + la consigne.
      // "webp" n'est pas accepté par flux-kontext-pro (output_format "jpg" ou "png").
      output = await run(
        modelId,
        { prompt, input_image: image, aspect_ratio: "4:5", output_format: "png" },
        { env },
      );
    }
    url = outputToUrl(output);
  } catch (err) {
    throw new PreviewError("La génération de l'aperçu a échoué.", err);
  }

  if (!url || !isHttpUrl(url)) {
    throw new PreviewError("Sortie du modèle d'image invalide : URL http(s) attendue.");
  }
  return { url, prompt, mock: false };
}

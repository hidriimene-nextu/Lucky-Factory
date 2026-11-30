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


/** Personnalisation choisie par le client pour l'aperçu. */
export interface PreviewCustomization {
  /** Type d'anse (ex. « chain strap »). */
  anses: string;
  /** Détails de finition (fermeture, poches, broderie…). */
  details: string[];
  /** Libellé facultatif décrivant le tissu (ex. « denim jacket »). */
  fabricLabel?: string;
  /** Ancienne « couleur d'accent » : acceptée mais ignorée (elle faussait la couleur du tissu). */
  color?: PreviewColor;
  /**
   * Le vêtement porte des logos/écussons (repérés à l'analyse) : le sac doit
   * être rendu dans la matière unie du vêtement, sans aucun graphisme.
   */
  plainFabric?: { material?: string; colors?: string[] };
  /** Matière et couleurs du vêtement (issues de l'analyse) : décrites explicitement au modèle. */
  fabric?: { material?: string; colors?: string[] };
  /** Initiales du client (1 à 3 lettres) pour la broderie. */
  initiales?: string;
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
  "deep U-shaped scooped top opening finished with a rolled, piped rim. Smooth central front panel, framed by " +
  "heavily ruched, gathered side panels that form thick scalloped ruffles along both curved edges, the bag body " +
  "wider than it is tall. Fine topstitching along the edges.";

/** Rendu/mise en scène invariante (arrière-plan, lumière, cadrage). */
const STUDIO_STYLE_DIRECTION =
  "Plain seamless grey-mauve studio backdrop, soft diffused lighting, soft shadow beneath the bag, the whole " +
  "bag visible with margin around it, high detail, sharp focus, photorealistic textures, luxury e-commerce " +
  "photography, 4:5 aspect ratio. No people, no hands, no logo, no watermark.";

/** Anses : identifiant interne → description pour le modèle d'image. */
const HANDLE_PROMPTS: Record<string, string> = {
  courte: "a single short shoulder strap in the same fabric, with an adjustable buckle tab, attached with metal rings, exactly like the reference bag",
  longue: "a single longer shoulder strap in the same fabric, attached with metal rings",
  bandouliere: "a long adjustable crossbody strap in the same fabric, attached with metal rings",
  chaine: "a silver metal chain shoulder strap",
  chainette: "a fine silver chain shoulder strap",
};

/**
 * Décorations visibles : identifiant interne → description pour le modèle.
 * `null` = option invisible sur une vue de face (rien à dessiner).
 */
const DETAIL_PROMPTS: Record<string, string | null> = {
  clous: "small silver micro-studs scattered across the front panel and along the top rim",
  charms: "three small chrome charms (a four-pointed star, a puffy heart and a flower) hanging from one strap ring",
  "chaine-argent": "a fine decorative silver chain draped across the front panel",
  ruban: "a satin ribbon bow tied on one strap attachment, in a colour matching the fabric",
  "broderie-initiales": "small embroidered initials on the lower front panel",
  "doublure-satin": "a glimpse of glossy satin lining at the opening",
  "poche-interieure": null, // poche intérieure : invisible sur une vue de face
};

/** Ce qu'il faut explicitement exclure quand une décoration n'est PAS choisie. */
const DETAIL_EXCLUSIONS: Record<string, string> = {
  clous: "no studs, no rivets, no beads, no pearls",
  charms: "no charms or pendants",
  "chaine-argent": "no decorative chain on the bag body",
  ruban: "no ribbon or bow",
  "broderie-initiales": "no embroidery, no letters, no text",
};

function handlePrompt(anses: string): string {
  return HANDLE_PROMPTS[anses] ?? anses;
}

function detailPrompts(details: string[], initiales?: string): string[] {
  return [...new Set(details.map((d) => d.trim()).filter(Boolean))]
    .map((d) => {
      if (d === "broderie-initiales" && initiales) {
        return `the initials "${initiales}" embroidered small, in tone-on-tone thread, on the lower front panel`;
      }
      return d in DETAIL_PROMPTS ? DETAIL_PROMPTS[d] : d;
    })
    .filter((d): d is string => Boolean(d));
}

function detailExclusions(details: string[]): string[] {
  const chosen = new Set(details);
  return Object.entries(DETAIL_EXCLUSIONS)
    .filter(([key]) => !chosen.has(key))
    .map(([, text]) => text);
}

/** Décrit « couleurs + matière » à partir de l'analyse (ex. « black faux leather »). */
function fabricWords(f: { material?: string; colors?: string[] } | undefined): string | null {
  if (!f) return null;
  const colors = (f.colors ?? []).map((c) => c.trim()).filter(Boolean).slice(0, 2).join(" and ");
  const material = MATERIAL_NAMES[f.material ?? ""] ?? "";
  const words = `${colors} ${material}`.trim();
  return words || null;
}

/** Ligne « Material » : couleur et matière du vêtement, surface unie si le vêtement porte des logos. */
function materialLine(
  label: string | undefined,
  plain: PreviewCustomization["plainFabric"],
  fabric: PreviewCustomization["fabric"],
): string {
  if (plain) {
    const colors = (plain.colors ?? []).map((c) => c.trim()).filter(Boolean).slice(0, 2).join(" and ");
    const material = MATERIAL_NAMES[plain.material ?? ""] ?? "fabric";
    return (
      `Material: plain, solid ${colors ? `${colors} ` : ""}${material} taken from the garment, completely clean: ` +
      "no print, no graphic, no text, no stripe, no badge on any part of the bag. Keep exactly this colour."
    );
  }
  const words = fabricWords(fabric);
  if (words) {
    return `Material: the garment's ${words}, with exactly the same colour, shade, texture and pattern as in image 1.`;
  }
  return label
    ? `Material: an upcycled ${label}; keep its exact texture and color.`
    : "Material: keep the exact texture and color of the garment's base fabric shown in image 1.";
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
    "Image 1 is the customer's garment: it is the ONLY source of material and colour. Make the entire bag " +
      "(front panel, ruched sides, rim and strap) from this exact garment's base fabric, keeping its exact colour, " +
      "shade, texture and wash, and its all-over woven or printed pattern if the whole fabric is patterned " +
      "(plaid, floral, check...). Never change the colour of the fabric. Do not show the garment itself.",
    "Image 2 is a shape reference only: copy its silhouette, proportions, construction, ruched sides and strap " +
      "attachment, but ignore everything else about it: do not copy its colour, its leather, its studs or any of " +
      "its decorations.",
    // Droit des marques : aucun logo du vêtement ne doit se retrouver sur le sac.
    NO_BRANDING_RULE,
    BAG_SHAPE_DESCRIPTION,
    materialLine(label, options.plainFabric, options.fabric),
    `Handle: ${handlePrompt(options.anses)}, in silver finish hardware.`,
  ];
  const details = detailPrompts(options.details, options.initiales);
  parts.push(
    details.length > 0
      ? `Decorations: only ${details.join("; ")}. Nothing else is added.`
      : "Decorations: none. The bag is clean and unadorned.",
  );
  const exclusions = detailExclusions(options.details);
  if (exclusions.length > 0) parts.push(`Strictly: ${exclusions.join("; ")}.`);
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
      // Vêtement du client en 1er (seule source de matière), silhouette de référence en 2nd.
      const input = {
        prompt,
        image_input: [image, REFERENCE_BAG_IMAGE],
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

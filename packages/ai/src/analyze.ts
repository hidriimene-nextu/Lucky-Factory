import { createHash } from "node:crypto";
import { applyBrandRules, FabricAnalysisSchema, MATERIALS, type FabricAnalysis } from "@lf/core/schemas";
import { isMockMode, runModel } from "@lf/ai/replicate";

/** Environnement minimal : un dictionnaire de variables. */
type Env = Record<string, string | undefined>;

/** Signature d'une fonction d'exécution de modèle (compatible avec `runModel`). */
export type RunFn = (model: string, input: unknown, opts: { env: Env }) => Promise<unknown>;

/**
 * Modèle de vision Replicate utilisé par défaut (`owner/name`).
 * Surchargeable via `REPLICATE_VISION_MODEL` ou l'option `model`.
 */
export const DEFAULT_VISION_MODEL = "anthropic/claude-4.5-sonnet";

/** Slugs des modèles de sacs Lucky Factory proposés à l'analyse. */
const BAG_MODELS = ["lucky-denim", "lucky-hobo", "lucky-baguette", "lucky-tote"] as const;

/** Nombre maximal de jetons générés par le modèle de vision. */
const MAX_TOKENS = 1024;

/** Consigne envoyée au modèle de vision pour analyser un vêtement. */
export const ANALYSIS_PROMPT = `You are a textile upcycling expert for Lucky Factory, a workshop that turns garments into bags.
Analyze the photo of the garment or fabric provided and assess whether it can be used to make a bag.

Reply ONLY with a valid JSON object (no surrounding text, no Markdown fences), containing exactly these fields (keep the keys exactly as written):
- "adapte": boolean, true if the fabric is suitable for making a bag. Use false if the garment is too damaged, too small, or too stretchy / too thin for a bag.
- "matiere": one value among ${MATERIALS.map((m) => `"${m}"`).join(", ")} (use the value exactly as written).
- "couleurs": array of at least one dominant color, written in English.
- "etat": one value among "excellent", "bon", "use", "abime" (use the value exactly as written).
- "defauts": array of visible defects (stains, holes, wear, fading...), written in English; empty if there are none.
- "surface_cm2": integer, estimated usable fabric area in cm2.
- "modeles_compatibles": array of feasible bag model slugs among ${BAG_MODELS.map((m) => `"${m}"`).join(", ")} (empty if the fabric is not suitable).
- "raison": short explanation of your assessment, written in English.
- "confiance": number between 0 and 1 indicating your confidence in the analysis.
- "logo": boolean, true if any logo, brand name, emblem, crest, brand label or trademark is visible anywhere on the garment as an isolated element (chest logo, printed or embroidered brand name, branded patch, buttons or hardware with a brand mark). These areas will be left out of the bag, so a logo alone does NOT make the fabric unsuitable.
- "motif_marque": boolean, true ONLY if the base fabric itself is covered edge to edge by a repeating brand pattern (e.g. a repeated monogram canvas, a signature check or damier, a designer's all-over signature print, licensed cartoon or film characters printed all over): it cannot be used without reproducing the trademark. When true, set "adapte" to false.
  Logos, badges, patches, sponsor prints, brand lettering or branded stripes placed on an otherwise plain fabric are NOT a brand pattern, even when there are several of them (e.g. a black leather racing jacket with BMW, Motul and M-stripe badges): set "logo" to true, "motif_marque" to false, and judge "adapte" on the plain fabric that remains.

Logos are never, on their own, a reason to set "adapte" to false: only a brand pattern ("motif_marque") is. Do not mention logos as a reason for refusal in "raison".
- "marque": the brand name if it is clearly identifiable, otherwise null.

All free-text values (raison, couleurs, defauts) must be written in English.

Expected format example:
{"adapte": true, "matiere": "jean", "couleurs": ["blue"], "etat": "bon", "defauts": [], "surface_cm2": 1800, "modeles_compatibles": ["lucky-denim", "lucky-tote"], "raison": "Thick denim in good condition, with enough usable area.", "confiance": 0.85, "logo": false, "motif_marque": false, "marque": null}`;

/**
 * Garde-fou : un simple logo ne doit jamais faire refuser un vêtement. Si le
 * modèle a refusé uniquement à cause d'une marque (pas de motif de marque,
 * tissu ni abîmé ni trop petit, explication qui parle de logo/marque), on
 * réaccepte le tissu : le logo sera laissé de côté à l'atelier.
 */
export function undoLogoOnlyRefusal(a: FabricAnalysis): FabricAnalysis {
  if (a.adapte || a.motif_marque || a.etat === "abime" || a.surface_cm2 < 800) return a;
  const aboutBrand = /\b(logos?|brand(ed|ing|s)?|trademarks?|badges?|patch(es)?|sponsors?)\b/i.test(a.raison);
  if (!aboutBrand) return a;
  return {
    ...a,
    adapte: true,
    logo: true,
    modeles_compatibles: a.modeles_compatibles.length > 0 ? a.modeles_compatibles : [...BAG_MODELS],
    raison: "The garment carries logos or brand marks, but the rest of the fabric is usable: logos are left off the bag.",
  };
}

/** Erreur levée lorsque l'analyse IA échoue (appel en erreur ou sortie invalide). */
export class AnalysisError extends Error {
  /** Cause d'origine éventuelle. */
  override readonly cause?: unknown;

  constructor(message: string, cause?: unknown) {
    super(message);
    this.name = "AnalysisError";
    if (cause !== undefined) this.cause = cause;
  }
}

/** Options de `analyzeFabric`. */
export interface AnalyzeFabricOptions {
  /** Environnement à consulter (défaut : `process.env`). */
  env?: Env;
  /** Modèle de vision à utiliser (prioritaire sur l'environnement). */
  model?: string;
  /** Fonction d'exécution injectable (défaut : `runModel`). */
  run?: RunFn;
}

/** Normalise la sortie du modèle (chaîne ou tableau de fragments) en texte. */
function outputToText(output: unknown): string {
  if (Array.isArray(output)) return output.map((c) => (c == null ? "" : String(c))).join("");
  if (typeof output === "string") return output;
  if (output != null && typeof output === "object") return JSON.stringify(output);
  return output == null ? "" : String(output);
}

/**
 * Extrait le premier objet JSON analysable d'un texte
 * (gère les blocs ```json et le texte autour). Renvoie `undefined` sinon.
 */
function extractJson(text: string): unknown {
  for (let start = text.indexOf("{"); start >= 0; start = text.indexOf("{", start + 1)) {
    let depth = 0;
    let inString = false;
    let escaped = false;
    for (let i = start; i < text.length; i++) {
      const ch = text[i];
      if (inString) {
        if (escaped) escaped = false;
        else if (ch === "\\") escaped = true;
        else if (ch === '"') inString = false;
        continue;
      }
      if (ch === '"') inString = true;
      else if (ch === "{") depth++;
      else if (ch === "}") {
        depth--;
        if (depth === 0) {
          try {
            return JSON.parse(text.slice(start, i + 1));
          } catch {
            break;
          }
        }
      }
    }
  }
  return undefined;
}

/** Analyse simulée, déterministe, dérivée d'un hachage de l'image. */
function mockAnalysis(image: string): FabricAnalysis {
  const h = createHash("sha256").update(image).digest();
  const pick = <T>(arr: readonly T[], i: number): T => arr[h[i]! % arr.length]!;

  const matieres = MATERIALS.filter((m) => m !== "autre");
  const palette = ["blue", "black", "white", "beige", "brown", "red", "green", "grey", "camel"];
  const etats = ["excellent", "bon", "bon", "use", "abime"] as const;
  const defautsPossibles = ["slight fading", "small stain", "pilling", "loose seam", "hole"];
  /** Libellés anglais des matières et états (les valeurs enum restent inchangées). */
  const materialLabels: Record<string, string> = {
    jean: "denim",
    velours: "corduroy",
    tweed: "tweed",
    daim: "suede",
    lin: "linen",
    coton: "cotton",
    "simili-cuir": "faux leather",
    motif: "patterned",
    autre: "mixed",
  };
  const conditionLabels: Record<string, string> = {
    excellent: "excellent",
    bon: "good",
    use: "worn",
    abime: "damaged",
  };

  const matiere = pick(matieres, 0);
  const etat = pick(etats, 1);
  const couleurs = [pick(palette, 2)];
  if (h[3]! % 2 === 0) {
    const second = pick(palette, 4);
    if (second !== couleurs[0]) couleurs.push(second);
  }
  const nbDefauts = etat === "excellent" ? 0 : etat === "bon" ? h[5]! % 2 : 1 + (h[5]! % 2);
  const defauts = Array.from({ length: nbDefauts }, (_, i) => pick(defautsPossibles, 6 + i));
  const surface_cm2 = 400 + ((h[8]! << 8) | h[9]!) % 2600;
  const adapte = etat !== "abime" && surface_cm2 >= 800;
  const modeles_compatibles = adapte
    ? BAG_MODELS.filter((_, i) => (h[10]! >> i) & 1 || i === h[11]! % BAG_MODELS.length)
    : [];
  const material = materialLabels[matiere] ?? matiere;
  const raison = adapte
    ? `${material[0]!.toUpperCase()}${material.slice(1)} fabric in ${conditionLabels[etat]} condition, with enough usable area for a bag.`
    : etat === "abime"
      ? `${material[0]!.toUpperCase()}${material.slice(1)} fabric is too damaged to make a durable bag.`
      : `Usable fabric area is too small to make a bag.`;
  const confiance = Math.round((0.6 + (h[12]! / 255) * 0.35) * 100) / 100;

  return FabricAnalysisSchema.parse({
    adapte,
    matiere,
    couleurs,
    etat,
    defauts,
    surface_cm2,
    modeles_compatibles,
    raison,
    confiance,
  });
}

/**
 * Analyse la photo d'un vêtement/tissu et évalue son aptitude à devenir un sac.
 *
 * - Mode simulé (aucun jeton Replicate) : renvoie une analyse plausible et
 *   déterministe dérivée d'un hachage de `image`, sans appel au modèle.
 * - Mode réel : interroge le modèle de vision, extrait et valide l'objet JSON
 *   renvoyé ; une seconde tentative est faite si la sortie est invalide.
 *
 * @param image URL (ou data URI) de l'image à analyser.
 * @throws {AnalysisError} si l'appel échoue ou si la sortie reste invalide.
 */
export async function analyzeFabric(
  image: string,
  opts: AnalyzeFabricOptions = {},
): Promise<FabricAnalysis> {
  const env = opts.env ?? process.env;
  if (isMockMode(env)) return mockAnalysis(image);

  // `||` et non `??` : une variable d'env définie mais vide (ex: ".env.example"
  // copié sans être rempli, "REPLICATE_VISION_MODEL=") doit aussi retomber sur
  // le défaut, pas être envoyée telle quelle à Replicate (404 garanti).
  const model = opts.model || env.REPLICATE_VISION_MODEL || DEFAULT_VISION_MODEL;
  const run: RunFn = opts.run ?? ((m, input, o) => runModel(m, input, o));
  const input = { prompt: ANALYSIS_PROMPT, image, max_tokens: MAX_TOKENS };

  let lastIssue: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    let output: unknown;
    try {
      output = await run(model, input, { env });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      throw new AnalysisError(`Vision model call failed: ${msg}`, err);
    }
    const json = extractJson(outputToText(output));
    if (json === undefined) {
      lastIssue = new Error("No JSON object found in the model output");
      continue;
    }
    const parsed = FabricAnalysisSchema.safeParse(json);
    if (parsed.success) return applyBrandRules(undoLogoOnlyRefusal(parsed.data));
    lastIssue = parsed.error;
  }
  throw new AnalysisError("Invalid vision model output after two attempts", lastIssue);
}

import { createHash } from "node:crypto";
import { FabricAnalysisSchema, MATERIALS, type FabricAnalysis } from "@lf/core/schemas";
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
export const ANALYSIS_PROMPT = `Tu es un expert en upcycling textile pour Lucky Factory, atelier qui transforme des vêtements en sacs.
Analyse la photo du vêtement ou du tissu fourni et évalue s'il peut servir à fabriquer un sac.

Réponds UNIQUEMENT avec un objet JSON valide (sans texte autour, sans balises Markdown), contenant exactement ces champs :
- "adapte" : booléen, true si le tissu convient à la fabrication d'un sac. Mets false si le vêtement est trop abîmé, trop petit, ou trop extensible / trop fin pour un sac.
- "matiere" : une valeur parmi ${MATERIALS.map((m) => `"${m}"`).join(", ")}.
- "couleurs" : tableau d'au moins une couleur dominante (en français).
- "etat" : une valeur parmi "excellent", "bon", "use", "abime".
- "defauts" : tableau des défauts visibles (taches, trous, usure, décoloration…), vide s'il n'y en a pas.
- "surface_cm2" : entier, estimation de la surface de tissu exploitable en cm².
- "modeles_compatibles" : tableau des slugs de modèles de sacs réalisables parmi ${BAG_MODELS.map((m) => `"${m}"`).join(", ")} (vide si le tissu n'est pas adapté).
- "raison" : courte explication en français de ton évaluation.
- "confiance" : nombre entre 0 et 1 indiquant ta confiance dans l'analyse.

Exemple de format attendu :
{"adapte": true, "matiere": "jean", "couleurs": ["bleu"], "etat": "bon", "defauts": [], "surface_cm2": 1800, "modeles_compatibles": ["lucky-denim", "lucky-tote"], "raison": "Denim épais en bon état, surface suffisante.", "confiance": 0.85}`;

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
  const palette = ["bleu", "noir", "blanc", "beige", "marron", "rouge", "vert", "gris", "camel"];
  const etats = ["excellent", "bon", "bon", "use", "abime"] as const;
  const defautsPossibles = ["légère décoloration", "petite tache", "bouloches", "couture décousue", "trou"];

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
  const raison = adapte
    ? `Tissu en ${matiere} en état ${etat}, surface exploitable suffisante pour un sac.`
    : etat === "abime"
      ? `Tissu en ${matiere} trop abîmé pour fabriquer un sac durable.`
      : `Surface de tissu exploitable trop petite pour un sac.`;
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

  const model = opts.model ?? env.REPLICATE_VISION_MODEL ?? DEFAULT_VISION_MODEL;
  const run: RunFn = opts.run ?? ((m, input, o) => runModel(m, input, o));
  const input = { prompt: ANALYSIS_PROMPT, image, max_tokens: MAX_TOKENS };

  let lastIssue: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    let output: unknown;
    try {
      output = await run(model, input, { env });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      throw new AnalysisError(`Échec de l'appel au modèle de vision : ${msg}`, err);
    }
    const json = extractJson(outputToText(output));
    if (json === undefined) {
      lastIssue = new Error("Aucun objet JSON trouvé dans la sortie du modèle");
      continue;
    }
    const parsed = FabricAnalysisSchema.safeParse(json);
    if (parsed.success) return parsed.data;
    lastIssue = parsed.error;
  }
  throw new AnalysisError("Sortie du modèle de vision invalide après deux tentatives", lastIssue);
}

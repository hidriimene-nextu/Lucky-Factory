/**
 * Génération des visuels Lucky Factory.
 *
 * - Mode simulé (sans REPLICATE_API_TOKEN) : écrit un placeholder SVG élégant
 *   par clé (dégradé ivoire / poudre / lilas, étoile chromée, texte en denim).
 * - Mode réel : appelle un modèle d'image Replicate, télécharge le résultat
 *   et le convertit en WebP (1600 px de large au maximum).
 *
 * Le manifeste `manifest.json` est fusionné avec l'existant à chaque passage.
 *
 * Usage : `npx tsx scripts/generate-images.ts [--force]`
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { isMockMode, runModel } from "@lf/ai/replicate";

/** Format d'image demandé. */
export type Aspect = "1:1" | "4:5" | "16:9";

/** Entrée de assets/prompts.json. */
export interface PromptEntry {
  key: string;
  prompt: string;
  alt: string;
  aspect?: Aspect;
}

/** Entrée du manifeste consommé par le site. */
export interface ManifestEntry {
  src: string;
  alt: string;
  generated: boolean;
}

/** Manifeste complet : clé -> entrée. */
export type Manifest = Record<string, ManifestEntry>;

/** Slugs extraits du seed. */
export interface SeedSlugs {
  products: string[];
  models: string[];
}

/** Signature de l'exécuteur de modèle (compatible avec `runModel`). */
export type RunFn = (model: string, input: unknown) => Promise<unknown>;

/** Signature du téléchargeur d'images. */
export type DownloadFn = (url: string) => Promise<Buffer>;

/** Options de `generateAll`. */
export interface GenerateOptions {
  prompts: PromptEntry[];
  outDir: string;
  manifestPath: string;
  force?: boolean;
  env?: NodeJS.ProcessEnv;
  run?: RunFn;
  download?: DownloadFn;
}

/** Résultat de `generateAll`. */
export interface GenerateResult {
  written: string[];
  skipped: string[];
  manifest: Manifest;
}

/** Modèle d'image utilisé par défaut. */
export const DEFAULT_IMAGE_MODEL = "black-forest-labs/flux-1.1-pro";

/** Largeur maximale des WebP produits. */
const MAX_WIDTH = 1600;

// ---------------------------------------------------------------------------
// Lecture du seed
// ---------------------------------------------------------------------------

/** Extrait le bloc `INSERT INTO <table>` jusqu'à l'instruction suivante. */
function insertBlock(sql: string, table: string): string {
  const start = sql.search(new RegExp(`INSERT\\s+INTO\\s+${table}\\s*\\(`, "i"));
  if (start < 0) return "";
  const rest = sql.slice(start + 1);
  const next = rest.search(/INSERT\s+INTO\s/i);
  return next < 0 ? rest : rest.slice(0, next);
}

/** Récupère le 2e champ (slug) de chaque tuple `('uuid', 'slug', ...)`. */
function tupleSlugs(block: string): string[] {
  const re = /\(\s*'[0-9a-f-]{36}'\s*,\s*'([a-z0-9-]+)'/gi;
  const out: string[] = [];
  for (const m of block.matchAll(re)) out.push(m[1]!);
  return out;
}

/** Extrait les slugs des produits et des modèles de sacs du seed SQL. */
export function parseSeedSlugs(sql: string): SeedSlugs {
  return {
    products: tupleSlugs(insertBlock(sql, "products")),
    models: tupleSlugs(insertBlock(sql, "bag_models")),
  };
}

/** Liste les clés obligatoires absentes de prompts.json. */
export function missingKeys(prompts: PromptEntry[], slugs: SeedSlugs): string[] {
  const keys = new Set(prompts.map((p) => p.key));
  const required = [
    "hero",
    "placeholder",
    ...[1, 2, 3, 4, 5, 6].map((i) => `lifestyle-${i}`),
    ...[1, 2, 3, 4, 5].map((i) => `step-${i}`),
    ...slugs.models.map((s) => `model-${s}`),
    ...slugs.products,
  ];
  return required.filter((k) => !keys.has(k));
}

// ---------------------------------------------------------------------------
// Placeholder SVG (mode simulé)
// ---------------------------------------------------------------------------

/** Échappe le texte pour l'insérer dans du XML. */
function escapeXml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/** Découpe un texte en lignes d'environ `max` caractères (3 lignes max). */
function wrap(text: string, max: number): string[] {
  const lines: string[] = [];
  let cur = "";
  for (const word of text.split(/\s+/).filter(Boolean)) {
    if (cur && (cur + " " + word).length > max) {
      lines.push(cur);
      cur = word;
    } else {
      cur = cur ? `${cur} ${word}` : word;
    }
  }
  if (cur) lines.push(cur);
  if (lines.length > 3) {
    const kept = lines.slice(0, 3);
    kept[2] = `${kept[2]}…`;
    return kept;
  }
  return lines;
}

/** Dimensions du viewBox selon le format. */
function dims(aspect: Aspect | undefined): { w: number; h: number } {
  if (aspect === "16:9") return { w: 1600, h: 900 };
  if (aspect === "1:1") return { w: 1000, h: 1000 };
  return { w: 800, h: 1000 };
}

/** Chemin d'une étoile à 4 branches centrée en (cx, cy). */
function starPath(cx: number, cy: number, r: number): string {
  const k = r * 0.22;
  return [
    `M${cx} ${cy - r}`,
    `Q${cx + k} ${cy - k} ${cx + r} ${cy}`,
    `Q${cx + k} ${cy + k} ${cx} ${cy + r}`,
    `Q${cx - k} ${cy + k} ${cx - r} ${cy}`,
    `Q${cx - k} ${cy - k} ${cx} ${cy - r}Z`,
  ].join(" ");
}

/** Construit un placeholder SVG aux couleurs de la marque. */
export function placeholderSvg(entry: PromptEntry): string {
  const { w, h } = dims(entry.aspect);
  const r = Math.min(w, h) * 0.16;
  const cx = w / 2;
  const cy = h * 0.4;
  const fontSize = Math.round(Math.min(w, h) * 0.045);
  const lines = wrap(entry.alt, Math.max(18, Math.floor((w * 0.8) / (fontSize * 0.55))));
  const textY = cy + r + fontSize * 2.2;
  const tspans = lines
    .map((l, i) => `<tspan x="${cx}" dy="${i === 0 ? 0 : fontSize * 1.3}">${escapeXml(l)}</tspan>`)
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${escapeXml(entry.alt)}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#F5F1EB"/>
      <stop offset="0.55" stop-color="#C8D6EA"/>
      <stop offset="1" stop-color="#C6B5E5"/>
    </linearGradient>
    <linearGradient id="chrome" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#FFFFFF"/>
      <stop offset="0.35" stop-color="#D9D9DD"/>
      <stop offset="0.6" stop-color="#9A9AA3"/>
      <stop offset="0.8" stop-color="#ECECF0"/>
      <stop offset="1" stop-color="#B9B9C0"/>
    </linearGradient>
  </defs>
  <rect width="${w}" height="${h}" fill="url(#bg)"/>
  <path d="${starPath(cx, cy, r)}" fill="url(#chrome)" stroke="#FFFFFF" stroke-opacity="0.7" stroke-width="2"/>
  <path d="${starPath(cx + r * 1.5, cy - r * 0.9, r * 0.28)}" fill="url(#chrome)" opacity="0.85"/>
  <path d="${starPath(cx - r * 1.4, cy + r * 0.6, r * 0.18)}" fill="url(#chrome)" opacity="0.75"/>
  <text x="${cx}" y="${textY}" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="${fontSize}" fill="#122C40">${tspans}</text>
  <text x="${cx}" y="${h - fontSize}" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="${Math.round(fontSize * 0.55)}" letter-spacing="4" fill="#122C40" fill-opacity="0.7">LUCKY FACTORY</text>
</svg>
`;
}

// ---------------------------------------------------------------------------
// Mode réel
// ---------------------------------------------------------------------------

/** Téléchargement par défaut via `fetch`. */
const defaultDownload: DownloadFn = async (url) => {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Téléchargement impossible (${res.status}) : ${url}`);
  return Buffer.from(await res.arrayBuffer());
};

/** Extrait une URL de la sortie d'un modèle Replicate. */
function outputUrl(output: unknown): string {
  const first = Array.isArray(output) ? output[0] : output;
  if (typeof first === "string") return first;
  if (first && typeof first === "object") {
    const o = first as { url?: unknown };
    if (typeof o.url === "function") return String((o.url as () => unknown)());
    if (typeof o.url === "string") return o.url;
  }
  throw new Error("Sortie Replicate inattendue : aucune URL d'image");
}

// ---------------------------------------------------------------------------
// Orchestration
// ---------------------------------------------------------------------------

/** Lit le manifeste existant (objet vide si absent ou illisible). */
function readManifest(p: string): Manifest {
  try {
    return JSON.parse(fs.readFileSync(p, "utf8")) as Manifest;
  } catch {
    return {};
  }
}

/** Génère toutes les images manquantes (ou toutes avec `force`). */
export async function generateAll(opts: GenerateOptions): Promise<GenerateResult> {
  const env = opts.env ?? process.env;
  const mock = isMockMode(env);
  const run: RunFn = opts.run ?? ((model, input) => runModel(model, input, { env, timeoutMs: 180000 }));
  const download = opts.download ?? defaultDownload;
  // `||` et non `??` : une variable d'env vide doit aussi retomber sur le défaut.
  const model = env.REPLICATE_IMAGE_MODEL || DEFAULT_IMAGE_MODEL;
  const ext = mock ? "svg" : "webp";

  fs.mkdirSync(opts.outDir, { recursive: true });
  const manifest = readManifest(opts.manifestPath);
  const written: string[] = [];
  const skipped: string[] = [];

  for (const entry of opts.prompts) {
    const file = path.join(opts.outDir, `${entry.key}.${ext}`);
    const src = `/generated/${entry.key}.${ext}`;

    if (!opts.force && fs.existsSync(file)) {
      skipped.push(entry.key);
      // Fichier déjà présent : on s'assure qu'il figure au manifeste.
      if (!manifest[entry.key]) manifest[entry.key] = { src, alt: entry.alt, generated: !mock };
      continue;
    }

    if (mock) {
      fs.writeFileSync(file, placeholderSvg(entry));
    } else {
      const output = await run(model, {
        prompt: entry.prompt,
        aspect_ratio: entry.aspect ?? "4:5",
        output_format: "webp",
      });
      const raw = await download(outputUrl(output));
      const webp = await sharp(raw)
        .resize({ width: MAX_WIDTH, withoutEnlargement: true })
        .webp({ quality: 82 })
        .toBuffer();
      fs.writeFileSync(file, webp);
    }
    manifest[entry.key] = { src, alt: entry.alt, generated: !mock };
    written.push(entry.key);
  }

  fs.writeFileSync(opts.manifestPath, JSON.stringify(manifest, null, 2) + "\n");
  return { written, skipped, manifest };
}

// ---------------------------------------------------------------------------
// Point d'entrée CLI
// ---------------------------------------------------------------------------

/** Exécution en ligne de commande. */
async function main(): Promise<void> {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const prompts = JSON.parse(
    fs.readFileSync(path.join(root, "assets/prompts.json"), "utf8"),
  ) as PromptEntry[];
  const slugs = parseSeedSlugs(fs.readFileSync(path.join(root, "db/seed.sql"), "utf8"));
  const missing = missingKeys(prompts, slugs);
  if (missing.length > 0) {
    console.error(`Clés manquantes dans assets/prompts.json : ${missing.join(", ")}`);
    process.exitCode = 1;
    return;
  }
  const force = process.argv.includes("--force");
  const outDir = path.join(root, "apps/web/public/generated");
  const mode = isMockMode() ? "simulé (placeholders SVG)" : "réel (Replicate)";
  console.log(`Génération des images en mode ${mode}${force ? ", régénération forcée" : ""}…`);
  const res = await generateAll({
    prompts,
    outDir,
    manifestPath: path.join(outDir, "manifest.json"),
    force,
  });
  console.log(
    `Terminé : ${res.written.length} image(s) générée(s), ${res.skipped.length} ignorée(s) (déjà présentes), ` +
      `manifeste de ${Object.keys(res.manifest).length} entrée(s).`,
  );
}

// Garde : n'exécute main() que si le fichier est lancé directement.
const invokedDirectly =
  typeof process.argv[1] === "string" &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (invokedDirectly) {
  main().catch((err: unknown) => {
    console.error(`Échec de la génération : ${err instanceof Error ? err.message : String(err)}`);
    process.exitCode = 1;
  });
}

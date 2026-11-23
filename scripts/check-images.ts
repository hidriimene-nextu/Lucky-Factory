/**
 * Contrôle qualité des photos Lucky Factory.
 *
 * Pour chaque image d'un dossier (par défaut `assets/photos`) :
 * - mesure la définition (côté le plus court) et la netteté (variance du
 *   laplacien sur l'image en niveaux de gris) ;
 * - attribue un verdict : `ok`, `a-ameliorer` ou `a-regenerer` ;
 * - `a-ameliorer` : en mode réel, agrandissement x2 via un modèle Replicate
 *   (Real-ESRGAN par défaut) et écriture de `<nom>.upscaled.webp` ;
 * - `a-regenerer` : ajout (sans doublon) dans `regenerate.json`, liste
 *   consommée ensuite par `npm run images`.
 *
 * Un rapport `report.json` est écrit dans le dossier à chaque passage.
 *
 * Usage : `npm run images:check [dossier]`
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { isMockMode, runModel } from "@lf/ai/replicate";

/** Verdict de qualité d'une image. */
export type Verdict = "ok" | "a-ameliorer" | "a-regenerer";

/** Résultat de l'analyse d'une image. */
export interface ImageAssessment {
  name: string;
  width: number;
  height: number;
  bytes: number;
  sharpness: number;
  verdict: Verdict;
  reasons: string[];
  /** Nom du fichier agrandi (null si non produit). */
  upscaled?: string | null;
}

/** Rapport écrit dans `report.json`. */
export interface QualityReport {
  generatedAt: string;
  items: ImageAssessment[];
}

/** Signature de l'exécuteur de modèle (compatible avec `runModel`). */
export type RunFn = (model: string, input: unknown) => Promise<unknown>;

/** Signature du téléchargeur d'images. */
export type DownloadFn = (url: string) => Promise<Buffer>;

/** Options de `checkFolder`. */
export interface CheckOptions {
  env?: NodeJS.ProcessEnv;
  run?: RunFn;
  download?: DownloadFn;
  upscaleModel?: string;
}

/** Modèle d'agrandissement par défaut. */
export const DEFAULT_UPSCALE_MODEL = "nightmareai/real-esrgan";

/** Seuils de qualité. */
export const MIN_SIDE_REGENERATE = 600;
export const MIN_SIDE_OK = 1200;
export const MIN_SHARPNESS = 100;

/** Extensions d'images prises en charge -> type MIME. */
const MIME: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

// ---------------------------------------------------------------------------
// Mesures
// ---------------------------------------------------------------------------

/**
 * Variance de la réponse au laplacien (noyau 3x3 [0,1,0,1,-4,1,0,1,0])
 * calculée en JS sur les pixels bruts en niveaux de gris, sans écrêtage des
 * valeurs négatives. Les bords (1 px) sont ignorés.
 */
export async function laplacianVariance(buf: Buffer): Promise<number> {
  const { data, info } = await sharp(buf)
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const w = info.width;
  const h = info.height;
  const c = info.channels; // normalement 1 après greyscale
  if (w < 3 || h < 3) return 0;
  const px = (x: number, y: number) => data[(y * w + x) * c];
  let sum = 0;
  let sumSq = 0;
  let n = 0;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const v = px(x, y - 1) + px(x - 1, y) + px(x + 1, y) + px(x, y + 1) - 4 * px(x, y);
      sum += v;
      sumSq += v * v;
      n++;
    }
  }
  const mean = sum / n;
  return Math.max(0, sumSq / n - mean * mean);
}

/** Analyse une image et attribue un verdict avec ses raisons (en français). */
export async function assessImage(buf: Buffer, name: string): Promise<ImageAssessment> {
  const meta = await sharp(buf).metadata();
  const width = meta.width ?? 0;
  const height = meta.height ?? 0;
  const sharpness = Math.round((await laplacianVariance(buf)) * 100) / 100;
  const short = Math.min(width, height);
  const reasons: string[] = [];
  let verdict: Verdict = "ok";

  if (short < MIN_SIDE_REGENERATE) {
    verdict = "a-regenerer";
    reasons.push(
      `Définition trop faible : ${width}×${height} px (côté le plus court < ${MIN_SIDE_REGENERATE} px)`,
    );
    if (sharpness < MIN_SHARPNESS) {
      reasons.push(`Image floue : netteté ${sharpness} (< ${MIN_SHARPNESS})`);
    }
  } else {
    if (short < MIN_SIDE_OK) {
      reasons.push(
        `Définition insuffisante : ${width}×${height} px (côté le plus court < ${MIN_SIDE_OK} px)`,
      );
    }
    if (sharpness < MIN_SHARPNESS) {
      reasons.push(`Image floue : netteté ${sharpness} (< ${MIN_SHARPNESS})`);
    }
    if (reasons.length > 0) verdict = "a-ameliorer";
  }

  return { name, width, height, bytes: buf.length, sharpness, verdict, reasons };
}

// ---------------------------------------------------------------------------
// Orchestration
// ---------------------------------------------------------------------------

/** Téléchargeur par défaut (fetch). */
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

/** Lit `regenerate.json` (liste vide si absent ou illisible). */
function readList(p: string): string[] {
  try {
    const v: unknown = JSON.parse(fs.readFileSync(p, "utf8"));
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

/** Liste les images analysables d'un dossier (hors `*.upscaled.webp`). */
function listImages(dir: string): string[] {
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) => e.name)
    .filter((n) => !n.toLowerCase().endsWith(".upscaled.webp"))
    .filter((n) => path.extname(n).toLowerCase() in MIME)
    .sort();
}

/**
 * Analyse toutes les images d'un dossier, agrandit celles « à améliorer »
 * (mode réel), complète `regenerate.json` et écrit `report.json`.
 */
export async function checkFolder(dir: string, opts: CheckOptions = {}): Promise<QualityReport> {
  const env = opts.env ?? process.env;
  const mock = isMockMode(env);
  const run: RunFn = opts.run ?? ((model, input) => runModel(model, input, { env, timeoutMs: 180000 }));
  const download = opts.download ?? defaultDownload;
  // `||` et non `??` : une variable d'env vide doit aussi retomber sur le défaut.
  const model = opts.upscaleModel || env.REPLICATE_UPSCALE_MODEL || DEFAULT_UPSCALE_MODEL;

  const items: ImageAssessment[] = [];
  const toRegenerate: string[] = [];

  for (const name of listImages(dir)) {
    const file = path.join(dir, name);
    const buf = fs.readFileSync(file);
    const item = await assessImage(buf, name);

    if (item.verdict === "a-ameliorer") {
      item.upscaled = null;
      if (!mock) {
        // Agrandissement x2 : l'image est transmise en data URI.
        const mime = MIME[path.extname(name).toLowerCase()];
        const image = `data:${mime};base64,${buf.toString("base64")}`;
        const output = await run(model, { image, scale: 2 });
        const raw = await download(outputUrl(output));
        const outName = `${path.basename(name, path.extname(name))}.upscaled.webp`;
        await sharp(raw).webp({ quality: 90 }).toFile(path.join(dir, outName));
        item.upscaled = outName;
      }
    } else if (item.verdict === "a-regenerer") {
      toRegenerate.push(name);
    }
    items.push(item);
  }

  // Ajout sans doublon dans regenerate.json (les entrées existantes sont conservées).
  if (toRegenerate.length > 0) {
    const listPath = path.join(dir, "regenerate.json");
    const list = readList(listPath);
    for (const n of toRegenerate) if (!list.includes(n)) list.push(n);
    fs.writeFileSync(listPath, `${JSON.stringify(list, null, 2)}\n`);
  }

  const report: QualityReport = { generatedAt: new Date().toISOString(), items };
  fs.writeFileSync(path.join(dir, "report.json"), `${JSON.stringify(report, null, 2)}\n`);
  return report;
}

// ---------------------------------------------------------------------------
// Point d'entrée CLI
// ---------------------------------------------------------------------------

/** Libellés français des verdicts. */
const LABELS: Record<Verdict, string> = {
  ok: "OK",
  "a-ameliorer": "À améliorer",
  "a-regenerer": "À régénérer",
};

/** Exécution en ligne de commande. */
async function main(): Promise<void> {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const arg = process.argv.slice(2).find((a) => !a.startsWith("-"));
  const dir = path.resolve(arg ?? path.join(root, "assets/photos"));
  if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) {
    console.error(`Dossier introuvable : ${dir}`);
    process.exitCode = 1;
    return;
  }
  const mode = isMockMode() ? "simulé (pas d'agrandissement)" : "réel (Replicate)";
  console.log(`Contrôle qualité des photos de ${dir} en mode ${mode}…`);
  const report = await checkFolder(dir);
  if (report.items.length === 0) {
    console.log("Aucune photo trouvée (formats acceptés : .jpg, .jpeg, .png, .webp).");
    return;
  }
  console.table(
    report.items.map((i) => ({
      Fichier: i.name,
      Dimensions: `${i.width}×${i.height}`,
      "Poids (Ko)": Math.round(i.bytes / 1024),
      Netteté: i.sharpness,
      Verdict: LABELS[i.verdict],
      Raisons: i.reasons.join(" ; ") || "—",
      Agrandie: i.upscaled ?? "—",
    })),
  );
  const count = (v: Verdict) => report.items.filter((i) => i.verdict === v).length;
  console.log(
    `Résumé : ${count("ok")} OK, ${count("a-ameliorer")} à améliorer, ${count("a-regenerer")} à régénérer. ` +
      `Rapport : ${path.join(dir, "report.json")}`,
  );
}

// Garde : n'exécute main() que si le fichier est lancé directement.
const invokedDirectly =
  typeof process.argv[1] === "string" &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (invokedDirectly) {
  main().catch((err: unknown) => {
    console.error(`Échec du contrôle qualité : ${err instanceof Error ? err.message : String(err)}`);
    process.exitCode = 1;
  });
}

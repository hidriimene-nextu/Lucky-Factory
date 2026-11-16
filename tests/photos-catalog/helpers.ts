import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";

export const ROOT = fileURLToPath(new URL("../../", import.meta.url));
export const PUBLIC_DIR = join(ROOT, "apps/web/public");
export const PHOTOS_DIR = join(PUBLIC_DIR, "photos");
export const SRC_DIR = join(ROOT, ".photos-src");
export const MANIFEST_PATH = join(PUBLIC_DIR, "generated/manifest.json");
export const PROMPTS_PATH = join(ROOT, "assets/prompts.json");

export interface ManifestEntry { src: string; alt: string; generated?: boolean }

export const readManifest = (): Record<string, ManifestEntry> =>
  JSON.parse(readFileSync(MANIFEST_PATH, "utf8"));

export const readPrompts = (): Array<{ key: string; alt: string }> =>
  JSON.parse(readFileSync(PROMPTS_PATH, "utf8"));

/** All files (recursive) under a directory, paths relative to it. */
export function walk(dir: string, base = dir): string[] {
  if (!existsSync(dir)) return [];
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p, base));
    else out.push(p.slice(base.length + 1));
  }
  return out;
}

export const photoFiles = (): string[] => walk(PHOTOS_DIR);

export async function seededDb(): Promise<PGlite> {
  const db = new PGlite();
  await db.exec(readFileSync(join(ROOT, "db/schema.sql"), "utf8"));
  await db.exec(readFileSync(join(ROOT, "db/seed.sql"), "utf8"));
  return db;
}

export async function rows<T = Record<string, unknown>>(db: PGlite, sql: string): Promise<T[]> {
  return (await db.query<T>(sql)).rows;
}

/** Spec rule for alts: no French accents, no " avec " / " sac " etc. */
const ALT_ACCENTS = /[éèêëàâçùûôîïœ]/i;
const ALT_FR_WORDS = /\s(avec|sac|une|des|les|pour|sur|dans|aux|du|en)\s/i;
export function frenchAltReason(alt: string): string | null {
  if (ALT_ACCENTS.test(alt)) return "accent";
  const m = ` ${alt} `.match(ALT_FR_WORDS);
  return m ? `word "${m[1]}"` : null;
}

/** Proper nouns that may legitimately keep French spelling in English prose. */
const PROPER_NOUNS = [
  "Marché des Capucins", "Caudéran", "Bègles", "Emmaüs", "Entre-deux-Mers",
  "Rocher de Palmer", "Saint-Michel", "Saint-James", "Chartrons", "Cap Ferret",
  "parc Bordelais", "Parc Bordelais", "Croix-Rouge",
];
const PROSE_FR_WORDS =
  /\b(avec|pour|dans|qui|est|une|les|aux|ses|cette|été|sac|sous|chez|leur|très|où|jusqu|d'une|d'un|l'atelier|parfait|parfaite|notre|idéal)\b/i;
const PROSE_ACCENTS = /[éèêëàâçùûôîïœ]/i;

/** Returns why a text looks French (after stripping proper nouns), or null. */
export function frenchProseReason(text: string): string | null {
  let t = text;
  for (const n of PROPER_NOUNS) t = t.split(n).join(" ");
  if (PROSE_ACCENTS.test(t)) return `accent in "${t}"`;
  const m = t.match(PROSE_FR_WORDS);
  return m ? `French word "${m[1]}"` : null;
}

const EN_STOP = /\b(the|and|of|with|a|an|its|this|for|in|to|from|by|on|is|was|has|been)\b/i;
export const hasEnglishStopword = (t: string): boolean => EN_STOP.test(t);

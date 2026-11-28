/**
 * Connexion à la base de données Lucky Factory (module serveur uniquement).
 *
 * Deux pilotes sont pris en charge derrière une même interface {@link Db} :
 * - `pg` (PostgreSQL réel) lorsqu'une URL de connexion est fournie ;
 * - `PGlite` (PostgreSQL embarqué, WASM) sinon, pour le développement et les tests.
 *
 * À l'ouverture, la base peut être initialisée automatiquement avec
 * `db/schema.sql` puis `db/seed.sql` si elle est vide (jamais de ré-amorçage).
 */
import fs from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import pg from "pg";
import { ACCOUNT_SQL } from "./account-schema";

/** Interface commune aux deux pilotes. */
export interface Db {
  /** Exécute une requête paramétrée ($1, $2...) et renvoie les lignes. */
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<{ rows: T[] }>;
  /** Exécute un script SQL pouvant contenir plusieurs instructions. */
  exec(sql: string): Promise<void>;
  /** Ferme la connexion (ou le pool). */
  close(): Promise<void>;
  /** Pilote utilisé. */
  kind: "pg" | "pglite";
}

/** Options de {@link createDb}. */
export interface CreateDbOptions {
  /** URL PostgreSQL : si présente, le pilote `pg` est utilisé. */
  url?: string;
  /** Dossier de données PGlite (`memory://` autorisé). Par défaut `<racine>/.data/pglite`. */
  dataDir?: string;
  /** Crée le schéma et les données de démonstration si la base est vide (vrai par défaut). */
  autoInit?: boolean;
}

/**
 * Remonte depuis `process.cwd()` jusqu'au dossier contenant `db/schema.sql`.
 * Renvoie `null` si aucun dossier ne convient.
 */
function findRepoRoot(): string | null {
  let dir = process.cwd();
  for (;;) {
    if (fs.existsSync(path.join(dir, "db", "schema.sql"))) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

/** Lit un fichier SQL du dossier `db/` à la racine du dépôt. */
function readSqlFile(name: string): string {
  const root = findRepoRoot();
  if (!root) throw new Error(`Fichier db/${name} introuvable depuis ${process.cwd()}`);
  return fs.readFileSync(path.join(root, "db", name), "utf8");
}

/** Dossier PGlite par défaut : `<racine du dépôt>/.data/pglite`. */
function defaultDataDir(): string {
  return path.join(findRepoRoot() ?? process.cwd(), ".data", "pglite");
}

/**
 * Détecte si une connexion PostgreSQL doit activer TLS : vrai si l'URL
 * demande explicitement `sslmode=require`, ou si l'hôte est un hôte Supabase
 * (`*.supabase.com`). Faux sinon (ex: Postgres local sans TLS).
 */
export function needsSsl(url: string): boolean {
  try {
    const parsed = new URL(url);
    if (parsed.searchParams.get("sslmode") === "require") return true;
    if (parsed.hostname.toLowerCase().endsWith(".supabase.com")) return true;
    return false;
  } catch {
    // URL non standard (ex: sans schéma reconnu par `URL`) : on retombe sur
    // une détection textuelle simple pour ne jamais planter ici.
    if (/sslmode=require/i.test(url)) return true;
    const hostMatch = /@([^/@:?]+)/.exec(url);
    if (hostMatch && hostMatch[1]!.toLowerCase().endsWith(".supabase.com")) return true;
    return false;
  }
}

/**
 * Crée le schéma s'il manque, puis n'insère les données de démonstration
 * qu'en conditions sûres : toujours avec PGlite (dev/tests), et avec `pg`
 * uniquement si `LF_SEED_DEMO_DATA=true` (jamais par défaut sur une vraie
 * base, Supabase en production incluse).
 */
async function ensureInitialized(db: Db): Promise<void> {
  const { rows } = await db.query<{ to_regclass: string | null }>(
    "SELECT to_regclass('public.bag_models')::text AS to_regclass",
  );
  if (!rows[0]?.to_regclass) {
    await db.exec(readSqlFile("schema.sql"));
    const shouldSeed = db.kind === "pglite" || process.env.LF_SEED_DEMO_DATA === "true";
    if (shouldSeed) await db.exec(readSqlFile("seed.sql"));
  }
  // Tables de l'espace client : script additif et idempotent, appliqué à
  // chaque ouverture pour mettre à jour une base existante sans la vider.
  // Un échec ici ne doit jamais rendre tout le site indisponible : on le
  // journalise et la connexion reste utilisable (seules les fonctions de
  // l'espace client seraient touchées).
  try {
    await db.exec(ACCOUNT_SQL);
  } catch (err) {
    console.error("[lf/db] Mise à jour des tables de l'espace client impossible", err);
  }
}

/** Ouvre un pool `pg`. */
function createPgDb(url: string): Db {
  const pool = new pg.Pool({
    connectionString: url,
    ...(needsSsl(url) ? { ssl: { rejectUnauthorized: false } } : {}),
  });
  return {
    kind: "pg",
    async query<T>(sql: string, params?: unknown[]) {
      const res = await pool.query(sql, params);
      return { rows: res.rows as T[] };
    },
    async exec(sql: string) {
      await pool.query(sql);
    },
    async close() {
      await pool.end();
    },
  };
}

/** Ouvre une instance PGlite (crée le dossier si besoin). */
async function createPgliteDb(dataDir: string): Promise<Db> {
  const isUrl = /^[a-z]+:\/\//i.test(dataDir);
  if (!isUrl) fs.mkdirSync(dataDir, { recursive: true });
  const lite = await PGlite.create(dataDir);
  return {
    kind: "pglite",
    async query<T>(sql: string, params?: unknown[]) {
      const res = await lite.query<T>(sql, params);
      return { rows: res.rows };
    },
    async exec(sql: string) {
      await lite.exec(sql);
    },
    async close() {
      if (!lite.closed) await lite.close();
    },
  };
}

/**
 * Crée une nouvelle connexion : `pg` si `url` est fournie, PGlite sinon.
 * Avec `autoInit` (par défaut), le schéma et les données sont créés si nécessaire.
 */
export async function createDb(options: CreateDbOptions = {}): Promise<Db> {
  const { url, dataDir, autoInit = true } = options;
  const db = url ? createPgDb(url) : await createPgliteDb(dataDir ?? defaultDataDir());
  if (autoInit) {
    try {
      await ensureInitialized(db);
    } catch (err) {
      await db.close().catch(() => {});
      throw err;
    }
  }
  return db;
}

let shared: Promise<Db> | null = null;

/**
 * Renvoie la connexion partagée du processus, configurée par l'environnement :
 * `DATABASE_URL` → `pg`, sinon PGlite dans `LF_PGLITE_DIR` (ou le dossier par défaut).
 * La promesse est mémorisée afin que des appels simultanés partagent la même instance.
 */
export function getDb(): Promise<Db> {
  if (!shared) {
    const url = process.env.DATABASE_URL || undefined;
    const dataDir = process.env.LF_PGLITE_DIR || undefined;
    const p = createDb(url ? { url } : { dataDir });
    shared = p;
    p.catch(() => {
      if (shared === p) shared = null;
    });
  }
  return shared;
}

/** Ferme la connexion partagée et réinitialise le singleton. */
export async function closeDb(): Promise<void> {
  const p = shared;
  shared = null;
  if (!p) return;
  const db = await p.catch(() => null);
  if (db) await db.close();
}

import { createHash } from "node:crypto";

/** URL de base de l'API Replicate. */
const API_BASE = "https://api.replicate.com/v1";

/** Environnement minimal : un dictionnaire de variables. */
type Env = Record<string, string | undefined>;

/** Fonction `fetch` injectable (utile pour les tests). */
type FetchLike = (url: string, init?: RequestInit) => Promise<Response>;

/** Codes d'erreur possibles renvoyés par le client Replicate. */
export type ReplicateErrorCode = "auth" | "http" | "failed" | "timeout";

/**
 * Erreur levée par le client Replicate.
 * Le message ne contient jamais le jeton d'API.
 */
export class ReplicateError extends Error {
  /** Catégorie de l'erreur. */
  readonly code: ReplicateErrorCode;
  /** Code HTTP éventuel de la réponse. */
  readonly status?: number;

  constructor(code: ReplicateErrorCode, message: string, status?: number) {
    super(message);
    this.name = "ReplicateError";
    this.code = code;
    if (status !== undefined) this.status = status;
  }
}

/** Options d'exécution de `runModel`. */
export interface RunModelOptions {
  /** Jeton d'API ; à défaut, lu dans `env.REPLICATE_API_TOKEN`. */
  token?: string;
  /** Implémentation de `fetch` (par défaut : `fetch` global). */
  fetch?: FetchLike;
  /** Intervalle entre deux interrogations, en ms (défaut : 1000). */
  pollIntervalMs?: number;
  /** Délai maximal avant abandon, en ms (défaut : 60000). */
  timeoutMs?: number;
  /** Environnement à consulter (défaut : `process.env`). */
  env?: Env;
}

/** Forme minimale d'une prédiction Replicate. */
interface Prediction {
  status?: string;
  output?: unknown;
  error?: unknown;
  urls?: { get?: string };
}

/**
 * Indique si le client fonctionne en mode simulé
 * (aucun jeton `REPLICATE_API_TOKEN` défini ou jeton vide).
 */
export function isMockMode(env: Env = process.env): boolean {
  return !env.REPLICATE_API_TOKEN;
}

/** Retire toute occurrence du jeton d'un texte. */
function sanitize(text: string, token: string): string {
  return token ? text.split(token).join("[REDACTED]") : text;
}

/** Attend `ms` millisecondes. */
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Effectue une requête et renvoie le corps JSON, ou lève une
 * `ReplicateError` ("auth" pour 401/403, "http" pour les autres échecs).
 */
async function request(
  doFetch: FetchLike,
  url: string,
  init: RequestInit,
  token: string,
): Promise<Prediction> {
  const res = await doFetch(url, init);
  if (!res.ok) {
    let detail = "";
    try {
      detail = sanitize((await res.text()).slice(0, 500), token);
    } catch {
      detail = "";
    }
    const suffix = detail ? ` : ${detail}` : "";
    if (res.status === 401 || res.status === 403) {
      throw new ReplicateError("auth", `Authentification Replicate refusée (${res.status})${suffix}`, res.status);
    }
    throw new ReplicateError("http", `Erreur HTTP Replicate ${res.status}${suffix}`, res.status);
  }
  return (await res.json()) as Prediction;
}

/**
 * Exécute un modèle Replicate et renvoie sa sortie.
 *
 * - Mode réel (jeton présent) : crée une prédiction puis l'interroge
 *   jusqu'à succès, échec/annulation ou expiration du délai.
 * - Mode simulé (sans jeton) : aucun appel réseau ; renvoie
 *   `mock://<modèle>/<12 premiers hex du sha256 de l'entrée>`.
 *
 * @param model Identifiant `owner/name` ou `owner/name:version`.
 * @param input Entrée transmise au modèle.
 */
export async function runModel(
  model: string,
  input: unknown,
  opts: RunModelOptions = {},
): Promise<unknown> {
  const env = opts.env ?? process.env;
  const token = opts.token || env.REPLICATE_API_TOKEN || "";

  if (!token) {
    const hash = createHash("sha256").update(JSON.stringify(input)).digest("hex").slice(0, 12);
    return `mock://${model}/${hash}`;
  }

  const doFetch: FetchLike = opts.fetch ?? ((url, init) => fetch(url, init));
  const pollIntervalMs = opts.pollIntervalMs ?? 1000;
  const timeoutMs = opts.timeoutMs ?? 60000;
  const deadline = Date.now() + timeoutMs;
  const headers = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };

  const colon = model.indexOf(":");
  let url: string;
  let body: unknown;
  if (colon >= 0) {
    url = `${API_BASE}/predictions`;
    body = { version: model.slice(colon + 1), input };
  } else {
    url = `${API_BASE}/models/${model}/predictions`;
    body = { input };
  }

  let pred = await request(doFetch, url, { method: "POST", headers, body: JSON.stringify(body) }, token);

  for (;;) {
    const status = pred.status;
    if (status === "succeeded") return pred.output;
    if (status === "failed" || status === "canceled") {
      const reason = pred.error != null ? sanitize(String(pred.error), token) : status;
      throw new ReplicateError("failed", `Prédiction Replicate en échec : ${reason}`);
    }
    const getUrl = pred.urls?.get;
    if (!getUrl) {
      throw new ReplicateError("failed", "Prédiction Replicate sans URL de suivi");
    }
    if (Date.now() + pollIntervalMs > deadline) {
      throw new ReplicateError("timeout", `Délai dépassé (${timeoutMs} ms) pour la prédiction Replicate`);
    }
    await sleep(pollIntervalMs);
    pred = await request(doFetch, getUrl, { method: "GET", headers }, token);
  }
}

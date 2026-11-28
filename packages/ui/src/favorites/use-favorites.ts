"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";

/**
 * Favoris (sacs « likés ») partagés par tout le site.
 *
 * - Toujours persistés dans le localStorage (`lf-favorites`), même sans compte.
 * - Si le visiteur est connecté, synchronisés avec son compte via
 *   `/api/favorites` : au premier chargement, les favoris locaux et ceux du
 *   compte sont fusionnés ; ensuite chaque clic est envoyé au serveur.
 * - Un seul magasin (module) pour toute la page : toutes les cartes produit,
 *   la fiche produit et le compteur du header restent synchronisés, et les
 *   autres onglets suivent via l'événement `storage`.
 *
 * Les favoris sont identifiés par le slug du produit.
 */

/** Clé localStorage des favoris. */
export const FAVORITES_STORAGE_KEY = "lf-favorites";

interface FavoritesState {
  slugs: readonly string[];
  /** Vrai une fois les favoris lus (localStorage puis compte). */
  ready: boolean;
  /** Vrai si les favoris sont synchronisés avec un compte connecté. */
  synced: boolean;
}

const SERVER_STATE: FavoritesState = { slugs: [], ready: false, synced: false };
let state: FavoritesState = SERVER_STATE;
const listeners = new Set<() => void>();
let initStarted = false;

function emit(next: FavoritesState) {
  state = next;
  for (const l of listeners) l();
}

function parse(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const v = JSON.parse(raw) as unknown;
    return Array.isArray(v) ? [...new Set(v.filter((s): s is string => typeof s === "string" && s.length > 0))] : [];
  } catch {
    return [];
  }
}

function readLocal(): string[] {
  try {
    return parse(window.localStorage.getItem(FAVORITES_STORAGE_KEY));
  } catch {
    return [];
  }
}

function writeLocal(slugs: readonly string[]) {
  try {
    window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(slugs));
  } catch {
    // Stockage indisponible (mode privé, quota) : favoris gardés en mémoire.
  }
}

async function callApi(method: "GET" | "PUT" | "DELETE", body?: unknown, slug?: string): Promise<string[] | null> {
  try {
    const url = slug ? `/api/favorites/${encodeURIComponent(slug)}` : "/api/favorites";
    const res = await fetch(url, {
      method,
      credentials: "same-origin",
      headers: body ? { "content-type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) return null; // 401 = non connecté
    const data = (await res.json()) as { slugs?: unknown };
    return Array.isArray(data.slugs) ? data.slugs.filter((s): s is string => typeof s === "string") : null;
  } catch {
    return null;
  }
}

async function init() {
  if (initStarted || typeof window === "undefined") return;
  initStarted = true;

  const local = readLocal();
  emit({ slugs: local, ready: true, synced: false });

  window.addEventListener("storage", (e) => {
    if (e.key !== FAVORITES_STORAGE_KEY) return;
    emit({ ...state, slugs: parse(e.newValue) });
  });

  await syncFavoritesWithAccount();
}

/**
 * Fusionne les favoris locaux avec ceux du compte connecté (sans effet si
 * personne n'est connecté). Appelée au chargement, et juste après une
 * connexion / inscription pour rapatrier les favoris ajoutés en invité.
 */
export async function syncFavoritesWithAccount(): Promise<void> {
  if (typeof window === "undefined") return;
  const server = await callApi("GET");
  if (!server) {
    emit({ ...state, ready: true, synced: false }); // non connecté : favoris locaux uniquement
    return;
  }
  const local = readLocal();
  const missing = local.filter((s) => !server.includes(s));
  const merged = missing.length > 0 ? ((await callApi("PUT", { slugs: missing })) ?? server) : server;
  writeLocal(merged);
  emit({ slugs: merged, ready: true, synced: true });
}

/** Ajoute ou retire un favori (optimiste, puis synchronisé avec le compte). */
async function toggleFavorite(slug: string) {
  const has = state.slugs.includes(slug);
  const next = has ? state.slugs.filter((s) => s !== slug) : [slug, ...state.slugs];
  writeLocal(next);
  emit({ ...state, slugs: next });
  if (!state.synced) return;
  const result = has ? await callApi("DELETE", undefined, slug) : await callApi("PUT", { slugs: [slug] });
  if (result) {
    writeLocal(result);
    emit({ ...state, slugs: result });
  }
}

/** Vide les favoris locaux (à la déconnexion, pour ne pas les laisser au prochain visiteur). */
export function clearLocalFavorites() {
  try {
    window.localStorage.removeItem(FAVORITES_STORAGE_KEY);
  } catch {
    // ignore
  }
  emit({ slugs: [], ready: true, synced: false });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Valeur retournée par {@link useFavorites}. */
export interface UseFavoritesResult {
  /** Slugs des produits favoris (le plus récent d'abord). */
  slugs: readonly string[];
  /** Nombre de favoris. */
  count: number;
  /** Vrai une fois les favoris chargés côté client. */
  ready: boolean;
  /** Vrai si les favoris sont enregistrés sur un compte connecté. */
  synced: boolean;
  /** Le produit est-il en favori ? */
  isFavorite: (slug: string) => boolean;
  /** Ajoute / retire un produit des favoris. */
  toggle: (slug: string) => void;
}

/** Hook d'accès aux favoris (compatible SSR : vide tant que le client n'est pas monté). */
export function useFavorites(): UseFavoritesResult {
  const snap = useSyncExternalStore(subscribe, () => state, () => SERVER_STATE);
  useEffect(() => {
    void init();
  }, []);
  const isFavorite = useCallback((slug: string) => snap.slugs.includes(slug), [snap.slugs]);
  const toggle = useCallback((slug: string) => void toggleFavorite(slug), []);
  return { slugs: snap.slugs, count: snap.slugs.length, ready: snap.ready, synced: snap.synced, isFavorite, toggle };
}

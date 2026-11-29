/**
 * Rend une image durable : la récupère (data URI ou lien d'un service d'IA),
 * la convertit en WebP et l'enregistre en base. Renvoie le chemin public
 * `/api/images/:id`. Les chemins internes du site (`/generated/…`, déjà
 * durables) et les images déjà stockées sont renvoyés tels quels.
 */
import sharp from "sharp";
import { saveImage, storedImageId, storedImagePath, type StoredImageKind } from "@lf/db/images";

/** Hôtes d'où l'on accepte de télécharger une image (sorties Replicate). */
const ALLOWED_HOSTS = [/^replicate\.delivery$/i, /\.replicate\.delivery$/i];
const MAX_BYTES = 12 * 1024 * 1024;
const MAX_SIDE = 1600;
const FETCH_TIMEOUT_MS = 15_000;

function isAllowedRemote(url: URL): boolean {
  return url.protocol === "https:" && ALLOWED_HOSTS.some((re) => re.test(url.hostname));
}

async function readBytes(source: string): Promise<Uint8Array | null> {
  const data = /^data:image\/(webp|png|jpe?g);base64,([A-Za-z0-9+/=]+)$/i.exec(source);
  if (data) {
    const buf = Buffer.from(data[2]!, "base64");
    return buf.byteLength <= MAX_BYTES ? buf : null;
  }
  let url: URL;
  try {
    url = new URL(source);
  } catch {
    return null;
  }
  if (!isAllowedRemote(url)) return null; // pas de téléchargement arbitraire (SSRF)
  const res = await fetch(url, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS), redirect: "error" });
  if (!res.ok) return null;
  const length = Number(res.headers.get("content-length") ?? 0);
  if (length > MAX_BYTES) return null;
  const buf = new Uint8Array(await res.arrayBuffer());
  return buf.byteLength <= MAX_BYTES ? buf : null;
}

/**
 * Stocke durablement l'image et renvoie son chemin public. En cas d'échec
 * (lien déjà expiré, format invalide…), renvoie la source d'origine pour ne
 * jamais bloquer le client.
 */
export async function persistImage(source: string, kind: StoredImageKind): Promise<string> {
  if (!source || source.startsWith("/")) return source; // déjà durable (chemin du site ou image stockée)
  if (storedImageId(source)) return source;
  try {
    const raw = await readBytes(source);
    if (!raw) return source;
    const webp = await sharp(raw)
      .rotate()
      .resize({ width: MAX_SIDE, height: MAX_SIDE, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 85 })
      .toBuffer();
    return storedImagePath(await saveImage(kind, "image/webp", webp));
  } catch (err) {
    console.error("[images] Could not store image durably", err);
    return source;
  }
}

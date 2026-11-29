/**
 * Stockage durable des images (module serveur uniquement) : photos des
 * vêtements envoyées par les clients et aperçus IA de leurs créations.
 *
 * Les images sont gardées dans la base (colonne bytea) et servies par
 * `/api/images/:id` : elles ne dépendent plus des liens temporaires des
 * services d'IA. Les aperçus jamais enregistrés dans une création sont
 * purgés au bout de 7 jours.
 */
import { getDb, type Db } from "@lf/db/connection";

export type StoredImageKind = "garment" | "preview";
export type StoredImageType = "image/webp" | "image/jpeg" | "image/png";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Chemin public d'une image stockée. */
export const storedImagePath = (id: string) => `/api/images/${id}`;

/** Identifiant d'une image stockée à partir de son chemin public (ou `null`). */
export function storedImageId(url: string | null | undefined): string | null {
  const m = /^\/api\/images\/([0-9a-f-]{36})$/i.exec(url ?? "");
  return m && UUID_RE.test(m[1]!) ? m[1]!.toLowerCase() : null;
}

/** Enregistre une image et renvoie son identifiant. */
export async function saveImage(
  kind: StoredImageKind,
  contentType: StoredImageType,
  bytes: Uint8Array,
  db?: Db,
): Promise<string> {
  const conn = db ?? (await getDb());
  const { rows } = await conn.query<{ id: string }>(
    `INSERT INTO stored_images (kind, content_type, bytes, size)
     VALUES ($1, $2, $3, $4) RETURNING id::text AS id`,
    [kind, contentType, Buffer.from(bytes), bytes.byteLength],
  );
  if (Math.random() < 0.02) await purgeOrphanImages(conn).catch(() => {});
  return rows[0]!.id;
}

/** Lit une image stockée, ou `null`. */
export async function getStoredImage(
  id: string,
  db?: Db,
): Promise<{ contentType: string; bytes: Uint8Array } | null> {
  if (!UUID_RE.test(id)) return null;
  const conn = db ?? (await getDb());
  const { rows } = await conn.query<{ content_type: string; bytes: Uint8Array }>(
    "SELECT content_type, bytes FROM stored_images WHERE id = $1::uuid",
    [id],
  );
  const row = rows[0];
  return row ? { contentType: row.content_type, bytes: new Uint8Array(row.bytes) } : null;
}

/**
 * Supprime les images de plus de 7 jours qui ne sont reliées à aucune
 * création (aperçus générés puis abandonnés, photos jamais utilisées).
 */
export async function purgeOrphanImages(db?: Db): Promise<number> {
  const conn = db ?? (await getDb());
  const { rows } = await conn.query<{ id: string }>(
    `DELETE FROM stored_images s
      WHERE s.created_at < now() - interval '7 days'
        AND NOT EXISTS (
          SELECT 1 FROM customization_requests c
           WHERE c.preview_url = '/api/images/' || s.id::text
              OR c.image_url = '/api/images/' || s.id::text
        )
      RETURNING s.id::text AS id`,
  );
  return rows.length;
}

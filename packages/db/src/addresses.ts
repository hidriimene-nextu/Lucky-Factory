/**
 * Carnet d'adresses d'un compte client (module serveur uniquement).
 *
 * Une seule adresse par défaut par compte : la définir comme telle retire le
 * drapeau des autres. La première adresse enregistrée devient l'adresse par
 * défaut ; supprimer l'adresse par défaut promeut la plus récente restante.
 */
import { z } from "zod";
import { getDb, type Db } from "@lf/db/connection";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_RE.test(value);
}

/** Données saisies pour une adresse (validées avec Zod côté API). */
export const AddressInputSchema = z.object({
  label: z.string().trim().max(40).optional().nullable(),
  fullName: z.string().trim().min(1, "Full name is required.").max(120),
  line1: z.string().trim().min(1, "Address is required.").max(200),
  line2: z.string().trim().max(200).optional().nullable(),
  city: z.string().trim().min(1, "City is required.").max(120),
  postalCode: z.string().trim().min(1, "Postal code is required.").max(20),
  country: z.string().regex(/^[A-Z]{2}$/, "Choose a country."),
  phone: z.string().trim().max(40).optional().nullable(),
  isDefault: z.boolean().optional(),
});
export type AddressInput = z.infer<typeof AddressInputSchema>;

/** Adresse enregistrée. */
export interface SavedAddress {
  id: string;
  label: string | null;
  fullName: string;
  line1: string;
  line2: string | null;
  city: string;
  postalCode: string;
  country: string;
  phone: string | null;
  isDefault: boolean;
  createdAt: Date;
}

interface AddressRow {
  id: string;
  label: string | null;
  full_name: string;
  line1: string;
  line2: string | null;
  city: string;
  postal_code: string;
  country: string;
  phone: string | null;
  is_default: boolean;
  created_at: Date | string;
}

const COLUMNS =
  "id::text AS id, label, full_name, line1, line2, city, postal_code, country, phone, is_default, created_at";

function toAddress(r: AddressRow): SavedAddress {
  return {
    id: r.id,
    label: r.label,
    fullName: r.full_name,
    line1: r.line1,
    line2: r.line2,
    city: r.city,
    postalCode: r.postal_code,
    country: r.country.trim(),
    phone: r.phone,
    isDefault: r.is_default,
    createdAt: new Date(r.created_at),
  };
}

async function resolveDb(db?: Db): Promise<Db> {
  return db ?? (await getDb());
}

const blank = (v: string | null | undefined) => (v && v.trim() ? v.trim() : null);

/** Adresses du compte : l'adresse par défaut d'abord, puis les plus récentes. */
export async function listAddresses(userId: string, db?: Db): Promise<SavedAddress[]> {
  if (!isUuid(userId)) return [];
  const conn = await resolveDb(db);
  const { rows } = await conn.query<AddressRow>(
    `SELECT ${COLUMNS} FROM addresses WHERE user_id = $1::uuid ORDER BY is_default DESC, created_at DESC`,
    [userId],
  );
  return rows.map(toAddress);
}

/** Adresse par défaut du compte, ou `null`. */
export async function getDefaultAddress(userId: string, db?: Db): Promise<SavedAddress | null> {
  return (await listAddresses(userId, db))[0] ?? null;
}

async function clearDefault(conn: Db, userId: string): Promise<void> {
  await conn.query("UPDATE addresses SET is_default = false WHERE user_id = $1::uuid", [userId]);
}

/** Enregistre une nouvelle adresse. */
export async function createAddress(userId: string, input: AddressInput, db?: Db): Promise<SavedAddress> {
  const conn = await resolveDb(db);
  const count = await conn.query<{ n: number }>(
    "SELECT count(*)::int AS n FROM addresses WHERE user_id = $1::uuid",
    [userId],
  );
  const makeDefault = input.isDefault === true || (count.rows[0]?.n ?? 0) === 0;
  if (makeDefault) await clearDefault(conn, userId);
  const { rows } = await conn.query<AddressRow>(
    `INSERT INTO addresses (user_id, label, full_name, line1, line2, city, postal_code, country, phone, is_default)
     VALUES ($1::uuid, $2, $3, $4, $5, $6, $7, $8, $9, $10)
     RETURNING ${COLUMNS}`,
    [
      userId,
      blank(input.label),
      input.fullName,
      input.line1,
      blank(input.line2),
      input.city,
      input.postalCode,
      input.country,
      blank(input.phone),
      makeDefault,
    ],
  );
  return toAddress(rows[0]!);
}

/** Modifie une adresse du compte ; `null` si elle n'appartient pas au compte. */
export async function updateAddress(
  userId: string,
  id: string,
  input: AddressInput,
  db?: Db,
): Promise<SavedAddress | null> {
  if (!isUuid(id)) return null;
  const conn = await resolveDb(db);
  if (input.isDefault === true) await clearDefault(conn, userId);
  const { rows } = await conn.query<AddressRow>(
    `UPDATE addresses SET label = $3, full_name = $4, line1 = $5, line2 = $6, city = $7,
       postal_code = $8, country = $9, phone = $10,
       is_default = CASE WHEN $11::boolean THEN true ELSE is_default END
     WHERE id = $2::uuid AND user_id = $1::uuid
     RETURNING ${COLUMNS}`,
    [
      userId,
      id,
      blank(input.label),
      input.fullName,
      input.line1,
      blank(input.line2),
      input.city,
      input.postalCode,
      input.country,
      blank(input.phone),
      input.isDefault === true,
    ],
  );
  return rows[0] ? toAddress(rows[0]) : null;
}

/** Définit l'adresse par défaut du compte ; `false` si elle n'appartient pas au compte. */
export async function setDefaultAddress(userId: string, id: string, db?: Db): Promise<boolean> {
  if (!isUuid(id)) return false;
  const conn = await resolveDb(db);
  const owned = await conn.query("SELECT 1 FROM addresses WHERE id = $1::uuid AND user_id = $2::uuid", [id, userId]);
  if (owned.rows.length === 0) return false;
  await clearDefault(conn, userId);
  await conn.query("UPDATE addresses SET is_default = true WHERE id = $1::uuid", [id]);
  return true;
}

/** Supprime une adresse du compte ; `false` si elle n'appartient pas au compte. */
export async function deleteAddress(userId: string, id: string, db?: Db): Promise<boolean> {
  if (!isUuid(id)) return false;
  const conn = await resolveDb(db);
  const { rows } = await conn.query<{ is_default: boolean }>(
    "DELETE FROM addresses WHERE id = $1::uuid AND user_id = $2::uuid RETURNING is_default",
    [id, userId],
  );
  if (rows.length === 0) return false;
  if (rows[0]!.is_default) {
    await conn.query(
      `UPDATE addresses SET is_default = true WHERE id = (
         SELECT id FROM addresses WHERE user_id = $1::uuid ORDER BY created_at DESC LIMIT 1)`,
      [userId],
    );
  }
  return true;
}

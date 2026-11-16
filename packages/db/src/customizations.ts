/**
 * Accès aux demandes de personnalisation (sac sur mesure à partir d'un vêtement).
 *
 * Toutes les requêtes sont paramétrées. Les transitions de statut utilisent un
 * `UPDATE ... WHERE status = ... RETURNING` conditionnel afin d'éviter les
 * conditions de course entre deux traitements simultanés.
 */
import {
  CustomizationRequestSchema,
  FabricAnalysisSchema,
  type CustomizationRequest,
  type CustomizationStatus,
  type FabricAnalysis,
} from "@lf/core/schemas";
import { getDb, type Db } from "./connection";

/** Codes d'erreur métier des demandes de personnalisation. */
export type CustomizationErrorCode = "not_found" | "invalid" | "invalid_state";

/** Erreur métier levée par les fonctions de ce module. */
export class CustomizationError extends Error {
  /** Code d'erreur exploitable par l'appelant. */
  readonly code: CustomizationErrorCode;

  constructor(code: CustomizationErrorCode, message: string) {
    super(message);
    this.name = "CustomizationError";
    this.code = code;
  }
}

/** Données nécessaires à la création d'une demande de personnalisation. */
export interface CreateCustomizationInput {
  /** URL de la photo du vêtement. */
  imageUrl: string;
  /** Résultat de l'analyse du tissu (validé par `FabricAnalysisSchema`). */
  analysis: FabricAnalysis;
  /** URL de l'aperçu généré, ou `null`. */
  previewUrl: string | null;
  /** Identifiant du modèle de sac choisi. */
  bagModelId: string;
  /** Options choisies par le client. */
  options: { anses: string; details: string[] };
  /** Prix en centimes (entier strictement positif). */
  price: number;
}

/** Filtres de {@link listCustomizationRequests}. */
export interface ListCustomizationFilters {
  /** Ne renvoie que les demandes ayant ce statut. */
  status?: CustomizationStatus;
}

/** Ligne brute de la table `customization_requests`. */
interface CustomizationRow {
  id: string;
  image_url: string;
  analysis: unknown;
  preview_url: string | null;
  bag_model_id: string;
  options: unknown;
  price: number;
  status: string;
  review_note: string | null;
  created_at: Date | string;
}

const COLUMNS =
  "id, image_url, analysis, preview_url, bag_model_id, options, price, status, review_note, created_at";

/** Décode une colonne jsonb (objet déjà décodé ou chaîne JSON selon le pilote). */
function parseJson(value: unknown): unknown {
  return typeof value === "string" ? JSON.parse(value) : value;
}

/** Convertit une ligne SQL en objet camelCase validé par le schéma. */
function mapRow(row: CustomizationRow): CustomizationRequest {
  return CustomizationRequestSchema.parse({
    id: row.id,
    imageUrl: row.image_url,
    analysis: parseJson(row.analysis),
    previewUrl: row.preview_url,
    bagModelId: row.bag_model_id,
    options: parseJson(row.options),
    price: row.price,
    status: row.status,
    reviewNote: row.review_note,
    createdAt: row.created_at,
  });
}

/** Renvoie la connexion fournie ou la connexion partagée. */
async function resolveDb(db?: Db): Promise<Db> {
  return db ?? (await getDb());
}

/**
 * Crée une demande de personnalisation au statut `pending_review`.
 * Lève `invalid` si l'analyse ou le prix est invalide, `not_found` si le modèle
 * de sac n'existe pas.
 */
export async function createCustomizationRequest(
  input: CreateCustomizationInput,
  db?: Db,
): Promise<CustomizationRequest> {
  const analysis = FabricAnalysisSchema.safeParse(input.analysis);
  if (!analysis.success) throw new CustomizationError("invalid", "Analyse du tissu invalide");
  if (!Number.isInteger(input.price) || input.price <= 0) {
    throw new CustomizationError("invalid", "Le prix doit être un entier strictement positif (centimes)");
  }
  const options = input.options;
  if (
    !options ||
    typeof options.anses !== "string" ||
    !Array.isArray(options.details) ||
    !options.details.every((d) => typeof d === "string")
  ) {
    throw new CustomizationError("invalid", "Options invalides");
  }

  const conn = await resolveDb(db);
  const model = await conn.query<{ id: string }>("SELECT id FROM bag_models WHERE id::text = $1", [
    input.bagModelId,
  ]);
  if (model.rows.length === 0) {
    throw new CustomizationError("not_found", `Modèle de sac introuvable : ${input.bagModelId}`);
  }

  try {
    const { rows } = await conn.query<CustomizationRow>(
      `INSERT INTO customization_requests
         (image_url, analysis, preview_url, bag_model_id, options, price, status)
       VALUES ($1, $2::jsonb, $3, $4, $5::jsonb, $6, 'pending_review')
       RETURNING ${COLUMNS}`,
      [
        input.imageUrl,
        JSON.stringify(analysis.data),
        input.previewUrl ?? null,
        input.bagModelId,
        JSON.stringify({ anses: options.anses, details: options.details }),
        input.price,
      ],
    );
    return mapRow(rows[0]!);
  } catch (err) {
    // Modèle supprimé entre la vérification et l'insertion (violation de clé étrangère).
    if ((err as { code?: string }).code === "23503") {
      throw new CustomizationError("not_found", `Modèle de sac introuvable : ${input.bagModelId}`);
    }
    throw err;
  }
}

/** Renvoie une demande par son identifiant, ou `null` si elle n'existe pas. */
export async function getCustomizationRequest(
  id: string,
  db?: Db,
): Promise<CustomizationRequest | null> {
  const conn = await resolveDb(db);
  const { rows } = await conn.query<CustomizationRow>(
    `SELECT ${COLUMNS} FROM customization_requests WHERE id::text = $1`,
    [id],
  );
  return rows[0] ? mapRow(rows[0]) : null;
}

/** Liste les demandes, des plus récentes aux plus anciennes, éventuellement filtrées par statut. */
export async function listCustomizationRequests(
  filters?: ListCustomizationFilters,
  db?: Db,
): Promise<CustomizationRequest[]> {
  const conn = await resolveDb(db);
  const params: unknown[] = [];
  let where = "";
  if (filters?.status) {
    params.push(filters.status);
    where = "WHERE status = $1";
  }
  const { rows } = await conn.query<CustomizationRow>(
    `SELECT ${COLUMNS} FROM customization_requests ${where} ORDER BY created_at DESC, id DESC`,
    params,
  );
  return rows.map(mapRow);
}

/** Distingue « introuvable » de « mauvais statut » après un UPDATE conditionnel sans effet. */
async function failTransition(conn: Db, id: string, action: string): Promise<never> {
  const { rows } = await conn.query<{ status: string }>(
    "SELECT status FROM customization_requests WHERE id::text = $1",
    [id],
  );
  if (rows.length === 0) throw new CustomizationError("not_found", `Demande introuvable : ${id}`);
  throw new CustomizationError(
    "invalid_state",
    `Impossible de ${action} une demande au statut ${rows[0]!.status}`,
  );
}

/**
 * Valide (`approve`) ou refuse (`reject`) une demande en attente de revue.
 * Enregistre la note éventuelle et la date de revue. Lève `not_found` si la
 * demande n'existe pas, `invalid_state` si elle n'est plus `pending_review`.
 */
export async function reviewCustomizationRequest(
  id: string,
  decision: "approve" | "reject",
  note?: string,
  db?: Db,
): Promise<CustomizationRequest> {
  if (decision !== "approve" && decision !== "reject") {
    throw new CustomizationError("invalid", `Décision inconnue : ${String(decision)}`);
  }
  const conn = await resolveDb(db);
  const status = decision === "approve" ? "approved" : "rejected";
  const { rows } = await conn.query<CustomizationRow>(
    `UPDATE customization_requests
        SET status = $2, review_note = $3, reviewed_at = now()
      WHERE id::text = $1 AND status = 'pending_review'
      RETURNING ${COLUMNS}`,
    [id, status, note ?? null],
  );
  if (rows[0]) return mapRow(rows[0]);
  return failTransition(conn, id, "examiner");
}

/**
 * Passe une demande au statut `ordered` (depuis `approved` ou `pending_review`).
 * Lève `not_found` si la demande n'existe pas, `invalid_state` sinon.
 */
export async function markCustomizationOrdered(id: string, db?: Db): Promise<CustomizationRequest> {
  const conn = await resolveDb(db);
  const { rows } = await conn.query<CustomizationRow>(
    `UPDATE customization_requests
        SET status = 'ordered'
      WHERE id::text = $1 AND status IN ('approved', 'pending_review')
      RETURNING ${COLUMNS}`,
    [id],
  );
  if (rows[0]) return mapRow(rows[0]);
  return failTransition(conn, id, "commander");
}

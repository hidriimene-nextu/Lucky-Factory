/**
 * Accès aux comptes utilisateurs (module serveur uniquement) : création,
 * lecture par email/id, vérification du mot de passe.
 *
 * Comme pour `@lf/db/orders` et `@lf/db/catalog`, chaque fonction accepte en
 * dernier argument une connexion {@link Db} facultative ; à défaut, la
 * connexion partagée {@link getDb} est utilisée. Le hash du mot de passe
 * n'est jamais renvoyé dans un objet {@link User} : il ne sort pas de ce
 * module (voir `verifyUserPassword` pour la vérification).
 */
import { getDb, type Db } from "@lf/db/connection";
import { UserSchema, type User } from "@lf/core/schemas";
import { hashPassword, verifyPassword } from "@lf/core/password";

/** Code d'erreur métier des comptes utilisateurs. */
export type UserErrorCode = "email_taken" | "invalid_credentials";

/** Erreur métier levée par les fonctions de ce module. */
export class UserError extends Error {
  readonly code: UserErrorCode;
  constructor(code: UserErrorCode, message: string) {
    super(message);
    this.name = "UserError";
    this.code = code;
  }
}

/** Ligne brute de la table `users`. */
interface UserRow {
  id: string;
  email: string;
  name: string | null;
  role: string;
  password_hash: string | null;
  created_at: Date | string;
}

const USER_COLUMNS = "id::text AS id, email, name, role, password_hash, created_at";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Indique si la chaîne est un uuid syntaxiquement valide (évite une erreur SQL). */
function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_RE.test(value);
}

function toUser(row: UserRow): User {
  return UserSchema.parse({
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role,
    createdAt: row.created_at,
  });
}

async function resolveDb(db?: Db): Promise<Db> {
  return db ?? (await getDb());
}

/** Normalise un email pour la comparaison/le stockage (minuscules, espaces retirés). */
function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/**
 * Crée un compte client avec mot de passe.
 *
 * @throws {UserError} `email_taken` si l'email est déjà utilisé.
 */
export async function createUser(
  input: { email: string; name: string; password: string },
  db?: Db,
): Promise<User> {
  const conn = await resolveDb(db);
  const email = normalizeEmail(input.email);
  const existing = await conn.query<{ id: string }>("SELECT id FROM users WHERE email = $1", [email]);
  if (existing.rows.length > 0) {
    throw new UserError("email_taken", `Un compte existe déjà avec l'adresse ${email}.`);
  }
  const passwordHash = hashPassword(input.password);
  const { rows } = await conn.query<UserRow>(
    `INSERT INTO users (email, name, role, password_hash)
     VALUES ($1, $2, 'client', $3)
     RETURNING ${USER_COLUMNS}`,
    [email, input.name, passwordHash],
  );
  return toUser(rows[0]!);
}

/**
 * Vérifie des identifiants de connexion et retourne le compte si valides.
 *
 * @throws {UserError} `invalid_credentials` si l'email est inconnu, le compte
 *   n'a pas de mot de passe (commande invité historique) ou le mot de passe
 *   ne correspond pas.
 */
export async function verifyUserPassword(email: string, password: string, db?: Db): Promise<User> {
  const conn = await resolveDb(db);
  const { rows } = await conn.query<UserRow>(
    `SELECT ${USER_COLUMNS} FROM users WHERE email = $1`,
    [normalizeEmail(email)],
  );
  const row = rows[0];
  if (!row || !row.password_hash || !verifyPassword(password, row.password_hash)) {
    throw new UserError("invalid_credentials", "Adresse e-mail ou mot de passe incorrect.");
  }
  return toUser(row);
}

/** Retourne un compte par son identifiant, ou `null` s'il n'existe pas. */
export async function getUserById(id: string, db?: Db): Promise<User | null> {
  if (!isUuid(id)) return null;
  const conn = await resolveDb(db);
  const { rows } = await conn.query<UserRow>(`SELECT ${USER_COLUMNS} FROM users WHERE id = $1::uuid`, [id]);
  return rows[0] ? toUser(rows[0]) : null;
}

/** Retourne un compte par son email, ou `null` s'il n'existe pas. */
export async function getUserByEmail(email: string, db?: Db): Promise<User | null> {
  const conn = await resolveDb(db);
  const { rows } = await conn.query<UserRow>(`SELECT ${USER_COLUMNS} FROM users WHERE email = $1`, [
    normalizeEmail(email),
  ]);
  return rows[0] ? toUser(rows[0]) : null;
}

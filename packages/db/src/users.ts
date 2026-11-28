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

/** Hash factice (calculé une fois) pour égaliser le temps de réponse d'une connexion. */
const DUMMY_HASH = hashPassword("lucky-factory-timing-equalizer");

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
  if (!row || !row.password_hash) {
    // Même coût de calcul qu'une vraie vérification : on ne révèle pas, par le
    // temps de réponse, si l'adresse correspond à un compte.
    verifyPassword(password, DUMMY_HASH);
    throw new UserError("invalid_credentials", "Adresse e-mail ou mot de passe incorrect.");
  }
  if (!verifyPassword(password, row.password_hash)) {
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

// -----------------------------------------------------------------------------
// Espace client : coordonnées, préférences, mot de passe, suppression du compte
// -----------------------------------------------------------------------------

/** Coordonnées et préférences du compte (affichées dans l'espace client). */
export interface AccountProfile {
  id: string;
  email: string;
  name: string | null;
  phone: string | null;
  newsletter: boolean;
  createdAt: Date;
}

/** Code d'erreur des opérations de l'espace client. */
export type AccountErrorCode = "email_taken" | "invalid_password" | "not_found";

/** Erreur métier de l'espace client. */
export class AccountError extends Error {
  readonly code: AccountErrorCode;
  constructor(code: AccountErrorCode, message: string) {
    super(message);
    this.name = "AccountError";
    this.code = code;
  }
}

interface ProfileRow {
  id: string;
  email: string;
  name: string | null;
  phone: string | null;
  newsletter: boolean | null;
  created_at: Date | string;
}

function toProfile(r: ProfileRow): AccountProfile {
  return {
    id: r.id,
    email: r.email,
    name: r.name,
    phone: r.phone,
    newsletter: r.newsletter === true,
    createdAt: new Date(r.created_at),
  };
}

const PROFILE_COLUMNS = "id::text AS id, email, name, phone, newsletter, created_at";

/** Coordonnées et préférences du compte, ou `null`. */
export async function getAccountProfile(id: string, db?: Db): Promise<AccountProfile | null> {
  if (!isUuid(id)) return null;
  const conn = await resolveDb(db);
  const { rows } = await conn.query<ProfileRow>(`SELECT ${PROFILE_COLUMNS} FROM users WHERE id = $1::uuid`, [id]);
  return rows[0] ? toProfile(rows[0]) : null;
}

/**
 * Met à jour nom, e-mail, téléphone et préférence newsletter.
 *
 * @throws {AccountError} `email_taken` si l'e-mail appartient à un autre compte.
 */
export async function updateAccountProfile(
  id: string,
  input: { name: string; email: string; phone?: string | null; newsletter: boolean },
  db?: Db,
): Promise<AccountProfile> {
  const conn = await resolveDb(db);
  const email = normalizeEmail(input.email);
  const taken = await conn.query("SELECT 1 FROM users WHERE email = $1 AND id <> $2::uuid", [email, id]);
  if (taken.rows.length > 0) {
    throw new AccountError("email_taken", "An account already exists with this e-mail address.");
  }
  const phone = input.phone && input.phone.trim() ? input.phone.trim() : null;
  const { rows } = await conn.query<ProfileRow>(
    `UPDATE users SET name = $2, email = $3, phone = $4, newsletter = $5
     WHERE id = $1::uuid RETURNING ${PROFILE_COLUMNS}`,
    [id, input.name.trim(), email, phone, input.newsletter],
  );
  if (!rows[0]) throw new AccountError("not_found", "Account not found.");
  // La liste d'inscrits de la newsletter suit la préférence du compte.
  if (input.newsletter) {
    await conn.query("INSERT INTO newsletter_subscribers (email) VALUES ($1) ON CONFLICT (email) DO NOTHING", [email]);
  } else {
    await conn.query("DELETE FROM newsletter_subscribers WHERE email = $1", [email]);
  }
  return toProfile(rows[0]);
}

/** Vérifie le mot de passe actuel d'un compte (sans lever d'erreur). */
async function checkPassword(conn: Db, id: string, password: string): Promise<boolean> {
  const { rows } = await conn.query<{ password_hash: string | null }>(
    "SELECT password_hash FROM users WHERE id = $1::uuid",
    [id],
  );
  const hash = rows[0]?.password_hash;
  return Boolean(hash && verifyPassword(password, hash));
}

/**
 * Change le mot de passe après vérification de l'actuel.
 *
 * @throws {AccountError} `invalid_password` si le mot de passe actuel est faux.
 */
export async function changeUserPassword(
  id: string,
  currentPassword: string,
  newPassword: string,
  db?: Db,
): Promise<void> {
  if (!isUuid(id)) throw new AccountError("not_found", "Account not found.");
  const conn = await resolveDb(db);
  if (!(await checkPassword(conn, id, currentPassword))) {
    throw new AccountError("invalid_password", "Your current password is incorrect.");
  }
  await conn.query(
    "UPDATE users SET password_hash = $2, session_version = session_version + 1 WHERE id = $1::uuid",
    [id, hashPassword(newPassword)],
  );
}

/**
 * Version de session courante du compte (`null` si le compte n'existe plus).
 * Un jeton de session portant une autre version est refusé.
 */
export async function getSessionVersion(id: string, db?: Db): Promise<number | null> {
  if (!isUuid(id)) return null;
  const conn = await resolveDb(db);
  const { rows } = await conn.query<{ v: number }>(
    "SELECT session_version AS v FROM users WHERE id = $1::uuid",
    [id],
  );
  return rows[0] ? Number(rows[0].v) : null;
}

/** Invalide toutes les sessions du compte (« se déconnecter partout »). Renvoie la nouvelle version. */
export async function bumpSessionVersion(id: string, db?: Db): Promise<number | null> {
  if (!isUuid(id)) return null;
  const conn = await resolveDb(db);
  const { rows } = await conn.query<{ v: number }>(
    "UPDATE users SET session_version = session_version + 1 WHERE id = $1::uuid RETURNING session_version AS v",
    [id],
  );
  return rows[0] ? Number(rows[0].v) : null;
}

/**
 * Supprime le compte après vérification du mot de passe. Les commandes sont
 * conservées (obligations comptables) mais détachées du compte ; favoris et
 * adresses sont supprimés avec lui.
 *
 * @throws {AccountError} `invalid_password` si le mot de passe est faux.
 */
export async function deleteUserAccount(id: string, password: string, db?: Db): Promise<void> {
  if (!isUuid(id)) throw new AccountError("not_found", "Account not found.");
  const conn = await resolveDb(db);
  if (!(await checkPassword(conn, id, password))) {
    throw new AccountError("invalid_password", "Your password is incorrect.");
  }
  await conn.query("UPDATE orders SET user_id = NULL WHERE user_id = $1::uuid", [id]);
  await conn.query("DELETE FROM users WHERE id = $1::uuid", [id]);
}

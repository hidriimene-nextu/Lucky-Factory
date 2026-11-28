/**
 * Script SQL de l'espace client (favoris, carnet d'adresses, newsletter,
 * préférences) : ADDITIF et idempotent, il ne supprime rien.
 *
 * Il est embarqué dans le code (et non lu depuis db/ sur le disque) parce
 * qu'en production (Vercel, fonctions serverless) le dossier db/ n'est pas
 * déployé avec le serveur. Appliqué à chaque ouverture de la base par
 * `connection.ts` et par `scripts/migrate-db.ts`.
 */
export const ACCOUNT_SQL = `
-- =============================================================================
-- Lucky Factory : espace client (favoris, carnet d'adresses, préférences)
-- -----------------------------------------------------------------------------
-- Script ADDITIF et idempotent : il ne supprime rien. Il est appliqué à chaque
-- ouverture de la base (voir packages/db/src/connection.ts) et par
-- scripts/migrate-db.ts, ce qui met à jour une base existante sans perdre ses
-- données.
-- =============================================================================

-- Authentification : hash du mot de passe (scrypt) et version de session
-- (incrémentée au changement de mot de passe : toutes les sessions ouvertes
-- ailleurs sont alors invalidées).
ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash text;
ALTER TABLE users ADD COLUMN IF NOT EXISTS session_version integer NOT NULL DEFAULT 0;

-- Journal des tentatives sensibles (connexion, inscription, aperçus IA) pour
-- limiter les abus (force brute, création de comptes en masse, coûts IA).
CREATE TABLE IF NOT EXISTS auth_attempts (
  id          bigserial PRIMARY KEY,
  kind        text NOT NULL,                           -- ex. login_email, login_ip, signup_ip, preview_user
  key         text NOT NULL,                           -- e-mail, adresse IP ou identifiant de compte
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS auth_attempts_lookup_idx ON auth_attempts (kind, key, created_at);

-- Préférences et coordonnées du compte
ALTER TABLE users ADD COLUMN IF NOT EXISTS phone text;
ALTER TABLE users ADD COLUMN IF NOT EXISTS newsletter boolean NOT NULL DEFAULT false;

-- Rattachement des demandes de personnalisation à un compte (NULL = invité)
ALTER TABLE customization_requests
  ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES users (id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS customization_requests_user_idx ON customization_requests (user_id);

-- Index pour l'historique de commandes d'un compte
CREATE INDEX IF NOT EXISTS orders_user_idx ON orders (user_id);

-- -----------------------------------------------------------------------------
-- favorites : sacs mis en favori par un compte
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS favorites (
  user_id     uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  product_id  uuid NOT NULL REFERENCES products (id) ON DELETE CASCADE,
  created_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, product_id)
);

-- -----------------------------------------------------------------------------
-- addresses : carnet d'adresses d'un compte (une seule adresse par défaut)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS addresses (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  label        text,                                      -- ex. "Home", "Work"
  full_name    text NOT NULL,
  line1        text NOT NULL,
  line2        text,
  city         text NOT NULL,
  postal_code  text NOT NULL,
  country      char(2) NOT NULL,
  phone        text,
  is_default   boolean NOT NULL DEFAULT false,
  created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS addresses_user_idx ON addresses (user_id);

-- -----------------------------------------------------------------------------
-- newsletter_subscribers : inscriptions à la newsletter (pied de page)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS newsletter_subscribers (
  email       text PRIMARY KEY,                        -- en minuscules
  created_at  timestamptz NOT NULL DEFAULT now()
);
`;

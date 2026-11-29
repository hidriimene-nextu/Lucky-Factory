-- =============================================================================
-- Lucky Factory : schéma de la base de données (PostgreSQL 16)
-- -----------------------------------------------------------------------------
-- Script idempotent : il supprime puis recrée toutes les tables. On peut donc
-- l'exécuter plusieurs fois de suite (ATTENTION : les données sont effacées).
-- Utilisation : psql "$DATABASE_URL" -f db/schema.sql
-- Conventions :
--   * clés primaires uuid générées par gen_random_uuid() (natif depuis PG 13) ;
--   * horodatages en timestamptz, valeur par défaut now() ;
--   * montants en centimes d'euro (entiers).
-- =============================================================================

-- Suppression des tables existantes (CASCADE retire aussi clés étrangères et index)
DROP TABLE IF EXISTS stored_images CASCADE;
DROP TABLE IF EXISTS auth_attempts CASCADE;
DROP TABLE IF EXISTS newsletter_subscribers CASCADE;
DROP TABLE IF EXISTS favorites CASCADE;
DROP TABLE IF EXISTS addresses CASCADE;
DROP TABLE IF EXISTS order_status_history CASCADE;
DROP TABLE IF EXISTS order_items CASCADE;
DROP TABLE IF EXISTS customization_requests CASCADE;
DROP TABLE IF EXISTS orders CASCADE;
DROP TABLE IF EXISTS products CASCADE;
DROP TABLE IF EXISTS fabrics CASCADE;
DROP TABLE IF EXISTS bag_models CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- -----------------------------------------------------------------------------
-- users : comptes clients et administrateurs
-- -----------------------------------------------------------------------------
CREATE TABLE users (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email          text NOT NULL UNIQUE,                    -- identifiant de connexion
  name           text,
  role           text NOT NULL DEFAULT 'client'
                 CHECK (role IN ('client', 'admin')),      -- client ou administrateur
  password_hash  text,                                     -- scrypt "salt:hash" en hex ; NULL = pas de compte (commande invité historique)
  created_at     timestamptz NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- bag_models : gabarits de sacs (tote, banane...) servant aux produits et à la
-- personnalisation
-- -----------------------------------------------------------------------------
CREATE TABLE bag_models (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug            text NOT NULL UNIQUE,
  name            text NOT NULL,
  description     text,
  base_price      integer NOT NULL CHECK (base_price > 0),  -- prix de base en centimes
  width_cm        numeric,                                  -- dimensions du sac
  height_cm       numeric,
  depth_cm        numeric,
  min_fabric_cm2  integer NOT NULL CHECK (min_fabric_cm2 > 0), -- surface de tissu minimale
  handle_options  text[] NOT NULL,                          -- options d'anses proposées
  image_key       text                                      -- clé de l'image dans le stockage
);

-- -----------------------------------------------------------------------------
-- fabrics : tissus upcyclés (matière, rareté, histoire)
-- -----------------------------------------------------------------------------
CREATE TABLE fabrics (
  id        uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug      text NOT NULL UNIQUE,
  name      text NOT NULL,
  material  text NOT NULL CHECK (material IN (
              'jean', 'velours', 'tweed', 'daim', 'lin', 'coton',
              'simili-cuir', 'motif', 'autre')),
  tier      text NOT NULL CHECK (tier IN ('standard', 'rare', 'precieux')), -- niveau de rareté
  color     text,
  story     text,                                          -- histoire du vêtement d'origine
  origin    text                                           -- provenance (facultative)
);

-- -----------------------------------------------------------------------------
-- products : sacs du catalogue (souvent pièces uniques)
-- -----------------------------------------------------------------------------
CREATE TABLE products (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug          text NOT NULL UNIQUE,
  name          text NOT NULL,
  description   text,
  story         text,
  price         integer NOT NULL CHECK (price > 0),        -- prix en centimes
  material      text NOT NULL CHECK (material IN (
                  'jean', 'velours', 'tweed', 'daim', 'lin', 'coton',
                  'simili-cuir', 'motif', 'autre')),
  fabric_id     uuid NOT NULL REFERENCES fabrics (id),     -- suppression du tissu interdite si utilisé
  bag_model_id  uuid NOT NULL REFERENCES bag_models (id),
  stock         integer NOT NULL DEFAULT 0 CHECK (stock >= 0),
  is_unique     boolean NOT NULL DEFAULT true,             -- pièce unique ?
  badges        text[] NOT NULL DEFAULT '{}',              -- ex. 'nouveau', 'dernière pièce'
  image_keys    text[] NOT NULL,                           -- clés des images dans le stockage
  created_at    timestamptz NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- orders : commandes (client connecté ou invité)
-- Statuts : pending_payment, paid, awaiting_garment, garment_received,
--           in_production, shipped, delivered, cancelled
-- -----------------------------------------------------------------------------
CREATE TABLE orders (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id            uuid REFERENCES users (id) ON DELETE SET NULL, -- NULL = commande invité (ou compte supprimé)
  email              text NOT NULL,
  customer_name      text,
  country            char(2),                               -- code pays ISO 3166-1 alpha-2
  subtotal           integer NOT NULL CHECK (subtotal >= 0), -- montants en centimes
  shipping           integer NOT NULL CHECK (shipping >= 0),
  total              integer NOT NULL CHECK (total >= 0),
  status             text NOT NULL DEFAULT 'pending_payment' CHECK (status IN (
                       'pending_payment', 'paid', 'awaiting_garment', 'garment_received',
                       'in_production', 'shipped', 'delivered', 'cancelled')),
  stripe_session_id  text,                                  -- session Stripe Checkout
  shipping_address   jsonb,                                 -- adresse de livraison (NULL si non fournie)
  shipping_method    text NOT NULL DEFAULT 'standard'
                     CHECK (shipping_method IN ('standard', 'express')), -- mode de livraison
  created_at         timestamptz NOT NULL DEFAULT now(),
  updated_at         timestamptz NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- customization_requests : demandes de sac sur mesure à partir d'un vêtement
-- Statuts : pending_review, approved, rejected, ordered
-- -----------------------------------------------------------------------------
CREATE TABLE customization_requests (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  image_url     text NOT NULL,                             -- photo du vêtement envoyée
  analysis      jsonb NOT NULL,                            -- résultat de l'analyse (matière, état...)
  preview_url   text,                                      -- aperçu généré (facultatif)
  bag_model_id  uuid NOT NULL REFERENCES bag_models (id),
  options       jsonb NOT NULL DEFAULT '{}',               -- options choisies (anses, doublure...)
  price         integer NOT NULL CHECK (price > 0),        -- prix en centimes
  status        text NOT NULL DEFAULT 'pending_review' CHECK (status IN (
                  'pending_review', 'approved', 'rejected', 'ordered')),
  review_note   text,                                      -- commentaire de l'atelier
  created_at    timestamptz NOT NULL DEFAULT now(),
  reviewed_at   timestamptz                                -- date de validation / refus
);

-- -----------------------------------------------------------------------------
-- order_items : lignes de commande (produit du catalogue OU personnalisation)
-- -----------------------------------------------------------------------------
CREATE TABLE order_items (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id          uuid NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
  kind              text NOT NULL CHECK (kind IN ('product', 'customization')),
  product_id        uuid REFERENCES products (id),
  customization_id  uuid REFERENCES customization_requests (id),
  name              text NOT NULL,                         -- libellé figé au moment de l'achat
  unit_price        integer NOT NULL CHECK (unit_price > 0),
  quantity          integer NOT NULL DEFAULT 1 CHECK (quantity >= 1),
  -- cohérence : exactement la référence correspondant au type de ligne
  CONSTRAINT order_items_kind_ref_check CHECK (
    (kind = 'product'       AND product_id IS NOT NULL AND customization_id IS NULL)
    OR
    (kind = 'customization' AND customization_id IS NOT NULL AND product_id IS NULL)
  )
);

-- -----------------------------------------------------------------------------
-- order_status_history : journal des changements de statut d'une commande
-- -----------------------------------------------------------------------------
CREATE TABLE order_status_history (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id     uuid NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
  from_status  text CHECK (from_status IN (                -- NULL pour le statut initial
                 'pending_payment', 'paid', 'awaiting_garment', 'garment_received',
                 'in_production', 'shipped', 'delivered', 'cancelled')),
  to_status    text NOT NULL CHECK (to_status IN (
                 'pending_payment', 'paid', 'awaiting_garment', 'garment_received',
                 'in_production', 'shipped', 'delivered', 'cancelled')),
  changed_at   timestamptz NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- Index
-- -----------------------------------------------------------------------------
CREATE INDEX products_slug_idx ON products (slug);                     -- fiche produit par slug
CREATE INDEX orders_status_idx ON orders (status);                     -- filtrage back-office
CREATE INDEX orders_created_at_idx ON orders (created_at);             -- tri chronologique
CREATE INDEX customization_requests_status_idx ON customization_requests (status); -- file de revue

# Base de données Lucky Factory

Schéma PostgreSQL 16 de la boutique (catalogue de sacs upcyclés, commandes et
demandes de personnalisation). Le fichier `db/schema.sql` est **idempotent** :
il commence par `DROP TABLE IF EXISTS ... CASCADE`, puis recrée toutes les
tables. Le relancer **efface donc toutes les données**.

Conventions : clés primaires `uuid` (`gen_random_uuid()`), horodatages
`timestamptz` (défaut `now()`), montants en **centimes** (entiers).

## Tables

| Table | Rôle |
|---|---|
| `users` | Comptes : `email` unique, `role` = `client` (défaut) ou `admin`. |
| `bag_models` | Gabarits de sacs : prix de base, dimensions (cm), surface de tissu minimale (`min_fabric_cm2`), options d'anses (`handle_options`), image. |
| `fabrics` | Tissus upcyclés : matière (`jean`, `velours`, `tweed`, `daim`, `lin`, `coton`, `simili-cuir`, `motif`, `autre`), rareté (`standard`, `rare`, `precieux`), couleur, histoire, provenance facultative. |
| `products` | Sacs du catalogue : prix, matière, tissu (`fabric_id`) et gabarit (`bag_model_id`), stock (défaut 0), pièce unique (défaut vrai), badges, images. Un tissu utilisé par un produit ne peut pas être supprimé. |
| `orders` | Commandes : client connecté (`user_id`) ou invité (`user_id` NULL), email obligatoire, pays (code ISO à 2 lettres), sous-total, livraison, total, statut, session Stripe. |
| `customization_requests` | Demandes de sac sur mesure : photo du vêtement, analyse (`jsonb`), aperçu, gabarit choisi, options (`jsonb`), prix, statut de revue, note de l'atelier. |
| `order_items` | Lignes de commande : `kind` = `product` (avec `product_id`) ou `customization` (avec `customization_id`), jamais les deux. Supprimées avec la commande (`ON DELETE CASCADE`). |
| `order_status_history` | Historique des changements de statut d'une commande (`from_status` NULL pour le premier). Supprimé avec la commande. |

Index : `products(slug)`, `orders(status)`, `orders(created_at)`,
`customization_requests(status)`.

## Statuts de commande (`orders.status`)

1. `pending_payment` : en attente de paiement (statut par défaut)
2. `paid` : payée
3. `awaiting_garment` : en attente du vêtement du client (personnalisation)
4. `garment_received` : vêtement reçu à l'atelier
5. `in_production` : en fabrication
6. `shipped` : expédiée
7. `delivered` : livrée
8. `cancelled` : annulée

## Statuts de personnalisation (`customization_requests.status`)

- `pending_review` : en attente de revue par l'atelier (défaut)
- `approved` : acceptée
- `rejected` : refusée
- `ordered` : commandée

## Utilisation sur un vrai serveur PostgreSQL

```bash
psql "$DATABASE_URL" -f db/schema.sql
psql "$DATABASE_URL" -f db/seed.sql
```

`DATABASE_URL` est l'URL de connexion, par exemple
`postgres://utilisateur:motdepasse@localhost:5432/luckyfactory`.

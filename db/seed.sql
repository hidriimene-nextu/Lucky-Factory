-- =============================================================================
-- Lucky Factory : données de démonstration (PostgreSQL 16)
-- -----------------------------------------------------------------------------
-- À exécuter juste après db/schema.sql (qui vide et recrée les tables) :
--   psql "$DATABASE_URL" -f db/schema.sql -f db/seed.sql
-- Script déterministe : tous les identifiants sont des UUID fixes, donc
-- rejouer schema + seed redonne exactement les mêmes données.
-- Montants en centimes d'euro.
-- Préfixes des UUID : a = users, b = bag_models, c = fabrics, d = products,
-- e = customization_requests, f = orders, 1 = order_items, 2 = historique.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Utilisateurs : une administratrice de l'atelier et une cliente
-- -----------------------------------------------------------------------------
INSERT INTO users (id, email, name, role, created_at) VALUES
  ('a0000000-0000-4000-8000-000000000001', 'atelier@luckyfactory.fr', 'Lucie Martin', 'admin',  '2026-01-05 09:00:00+01'),
  ('a0000000-0000-4000-8000-000000000002', 'camille.dubois@example.fr', 'Camille Dubois', 'client', '2026-03-12 18:24:00+01');

-- -----------------------------------------------------------------------------
-- Modèles de sacs (gabarits)
-- -----------------------------------------------------------------------------
INSERT INTO bag_models (id, slug, name, description, base_price, width_cm, height_cm, depth_cm, min_fabric_cm2, handle_options, image_key) VALUES
  ('b0000000-0000-4000-8000-000000000001', 'lucky-denim', 'Lucky Denim',
   'Notre sac signature : un porté épaule structuré, pensé pour sublimer le jean recyclé.',
   14900, 30, 22, 10, 2400, '{"courte","longue","bandouliere"}', 'model-lucky-denim'),
  ('b0000000-0000-4000-8000-000000000002', 'lucky-hobo', 'Lucky Hobo',
   'Forme souple en demi-lune, esprit Y2K, qui se glisse sous le bras.',
   13900, 34, 24, 8, 2600, '{"courte","chaine"}', 'model-lucky-hobo'),
  ('b0000000-0000-4000-8000-000000000003', 'lucky-baguette', 'Lucky Baguette',
   'La mini baguette rétro, parfaite pour les soirées bordelaises.',
   12000, 26, 13, 6, 1300, '{"courte","chaine","bandouliere"}', 'model-lucky-baguette'),
  ('b0000000-0000-4000-8000-000000000004', 'lucky-tote', 'Lucky Tote',
   'Le grand cabas du quotidien, assez vaste pour un ordinateur 14 pouces.',
   18000, 40, 35, 12, 4200, '{"courte","longue"}', 'model-lucky-tote');

-- -----------------------------------------------------------------------------
-- Tissus upcyclés : 9 tissus couvrant les 8 matières hors « autre », 3 niveaux de rareté
-- -----------------------------------------------------------------------------
INSERT INTO fabrics (id, slug, name, material, tier, color, story, origin) VALUES
  ('c0000000-0000-4000-8000-000000000001', 'jean-brut-501', 'Jean brut 501', 'jean', 'standard', 'indigo',
   'Un 501 usé jusqu''à la corde par un étudiant des Chartrons, aux genoux délavés par les années.', 'Collecte Croix-Rouge Bordeaux'),
  ('c0000000-0000-4000-8000-000000000002', 'jean-delave-y2k', 'Jean délavé Y2K', 'jean', 'rare', 'bleu glacier',
   'Un baggy taille basse des années 2000, délavé à la pierre, qui a connu toutes les soirées de l''époque.', 'Friperie Saint-Michel'),
  ('c0000000-0000-4000-8000-000000000003', 'velours-lilas', 'Velours côtelé lilas', 'velours', 'rare', 'lilas',
   'Une salopette en velours côtelé lilas, portée tout un hiver dans les vignes de l''Entre-deux-Mers.', 'Vide-grenier de Caudéran'),
  ('c0000000-0000-4000-8000-000000000004', 'tweed-bouclette', 'Tweed bouclette rose', 'tweed', 'precieux', 'rose poudré',
   'Une veste de tailleur en tweed bouclette des années 90, héritée d''une grand-mère bordelaise.', 'Don d''une cliente'),
  ('c0000000-0000-4000-8000-000000000005', 'daim-camel', 'Daim camel', 'daim', 'precieux', 'camel',
   'Une veste frangée en daim des années 70, retrouvée au fond d''une malle au marché des Capucins.', 'Marché des Capucins'),
  ('c0000000-0000-4000-8000-000000000006', 'lin-ecru', 'Lin écru', 'lin', 'standard', 'écru',
   'Une chemise de lin froissée qui a passé des étés entiers sur la plage du Cap Ferret.', 'Collecte Croix-Rouge Bordeaux'),
  ('c0000000-0000-4000-8000-000000000007', 'coton-vichy', 'Coton vichy', 'coton', 'standard', 'bleu et blanc',
   'Une robe vichy de pique-nique, témoin de dimanches au parc Bordelais.', 'Emmaüs Bègles'),
  ('c0000000-0000-4000-8000-000000000008', 'simili-noir', 'Simili-cuir noir', 'simili-cuir', 'standard', 'noir',
   'Un perfecto en simili-cuir qui a vibré dans tous les concerts du Rocher de Palmer.', 'Friperie Saint-Michel'),
  ('c0000000-0000-4000-8000-000000000009', 'foulard-papillons', 'Foulard papillons', 'motif', 'rare', 'multicolore',
   'Un grand foulard imprimé papillons, rapporté d''un voyage à Biarritz en 2003.', 'Vide-grenier de Caudéran');

-- -----------------------------------------------------------------------------
-- Produits du catalogue (pièces uniques ou petites séries)
-- Les pièces uniques déjà vendues (commandes ci-dessous) ont un stock à 0.
-- -----------------------------------------------------------------------------
INSERT INTO products (id, slug, name, description, story, price, material, fabric_id, bag_model_id, stock, is_unique, badges, image_keys, created_at) VALUES
  ('d0000000-0000-4000-8000-000000000001', 'lucky-denim-indigo', 'Lucky Denim Indigo',
   'Le sac signature en jean brut, coutures surpiquées orange.',
   'Ce jean 501 a accompagné un étudiant des Chartrons pendant cinq ans de fac. Ses poches arrière sont devenues la poche intérieure du sac.',
   14900, 'jean', 'c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 0, true,
   '{"upcycle"}', '{"lucky-denim-indigo-1","lucky-denim-indigo-2"}', '2026-06-02 10:00:00+02'),
  ('d0000000-0000-4000-8000-000000000002', 'lucky-denim-glacier', 'Lucky Denim Glacier',
   'Jean délavé Y2K et anse chaîne argentée.',
   'Ce baggy taille basse a dansé dans tous les clubs bordelais du début des années 2000. Son délavé unique ne se reproduira jamais.',
   16900, 'jean', 'c0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000001', 1, true,
   '{"nouveaute","upcycle"}', '{"lucky-denim-glacier-1","lucky-denim-glacier-2"}', '2026-10-20 10:00:00+02'),
  ('d0000000-0000-4000-8000-000000000003', 'lucky-hobo-lilas', 'Lucky Hobo Lilas',
   'Hobo en velours côtelé lilas, doublure satin.',
   'Cette salopette lilas a traversé un hiver de vendanges dans l''Entre-deux-Mers. Ses bretelles ont été réutilisées pour l''anse.',
   15900, 'velours', 'c0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000002', 1, true,
   '{"nouveaute","edition-limitee"}', '{"lucky-hobo-lilas-1","lucky-hobo-lilas-2"}', '2026-10-25 10:00:00+02'),
  ('d0000000-0000-4000-8000-000000000004', 'lucky-baguette-tweed', 'Lucky Baguette Tweed',
   'Mini baguette en tweed bouclette rose, fermoir doré.',
   'Cette veste de tailleur a été portée à chaque mariage de la famille pendant vingt ans. Ses boutons dorés ornent aujourd''hui le rabat.',
   22900, 'tweed', 'c0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000003', 1, true,
   '{"edition-limitee"}', '{"lucky-baguette-tweed-1","lucky-baguette-tweed-2"}', '2026-09-15 10:00:00+02'),
  ('d0000000-0000-4000-8000-000000000005', 'lucky-hobo-camel', 'Lucky Hobo Camel',
   'Hobo en daim camel avec franges d''origine.',
   'Cette veste frangée a fait le tour des festivals des années 70. Elle dormait dans une malle du marché des Capucins avant de renaître.',
   24900, 'daim', 'c0000000-0000-4000-8000-000000000005', 'b0000000-0000-4000-8000-000000000002', 1, true,
   '{"edition-limitee","upcycle"}', '{"lucky-hobo-camel-1","lucky-hobo-camel-2"}', '2026-08-30 10:00:00+02'),
  ('d0000000-0000-4000-8000-000000000006', 'lucky-tote-lin', 'Lucky Tote Lin',
   'Grand cabas en lin écru, idéal pour l''été.',
   'Cette chemise de lin a passé des étés entiers sur la plage du Cap Ferret. Son col est devenu le passepoil des anses.',
   18000, 'lin', 'c0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000004', 2, false,
   '{"upcycle"}', '{"lucky-tote-lin-1","lucky-tote-lin-2"}', '2026-05-10 10:00:00+02'),
  ('d0000000-0000-4000-8000-000000000007', 'lucky-baguette-vichy', 'Lucky Baguette Vichy',
   'Baguette en coton vichy, esprit pique-nique.',
   'Cette robe vichy a vu défiler les dimanches au parc Bordelais. Sa ceinture nouée sert désormais de bandoulière.',
   12900, 'coton', 'c0000000-0000-4000-8000-000000000007', 'b0000000-0000-4000-8000-000000000003', 0, true,
   '{"nouveaute"}', '{"lucky-baguette-vichy-1","lucky-baguette-vichy-2"}', '2026-11-02 10:00:00+01'),
  ('d0000000-0000-4000-8000-000000000008', 'lucky-denim-rock', 'Lucky Denim Rock',
   'Lucky Denim en simili-cuir noir, zip argenté.',
   'Ce perfecto a vibré dans tous les concerts du Rocher de Palmer. Ses fermetures éclair d''origine ont été conservées.',
   15900, 'simili-cuir', 'c0000000-0000-4000-8000-000000000008', 'b0000000-0000-4000-8000-000000000001', 1, true,
   '{"upcycle"}', '{"lucky-denim-rock-1","lucky-denim-rock-2"}', '2026-07-01 10:00:00+02'),
  ('d0000000-0000-4000-8000-000000000009', 'lucky-baguette-papillons', 'Lucky Baguette Papillons',
   'Baguette en foulard imprimé papillons, chaîne lilas.',
   'Ce foulard a été rapporté de Biarritz à l''été 2003 et noué sur des dizaines de sacs. Il vole aujourd''hui de ses propres ailes.',
   13900, 'motif', 'c0000000-0000-4000-8000-000000000009', 'b0000000-0000-4000-8000-000000000003', 1, true,
   '{"nouveaute","edition-limitee"}', '{"lucky-baguette-papillons-1","lucky-baguette-papillons-2"}', '2026-11-08 10:00:00+01'),
  ('d0000000-0000-4000-8000-000000000010', 'lucky-tote-denim', 'Lucky Tote Denim',
   'Cabas patchwork de jeans bruts.',
   'Ce cabas assemble trois jeans 501 collectés par la Croix-Rouge de Bordeaux. Chaque poche raconte un propriétaire différent.',
   19900, 'jean', 'c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000004', 0, true,
   '{"upcycle"}', '{"lucky-tote-denim-1","lucky-tote-denim-2"}', '2026-04-18 10:00:00+02'),
  ('d0000000-0000-4000-8000-000000000011', 'lucky-hobo-glacier', 'Lucky Hobo Glacier',
   'Hobo en jean délavé Y2K, anse courte.',
   'Ce jean taille basse a été chiné rue Saint-James après une vie de soirées. Son délavé glacier fait tout le charme du sac.',
   14900, 'jean', 'c0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000002', 1, true,
   '{"nouveaute"}', '{"lucky-hobo-glacier-1","lucky-hobo-glacier-2"}', '2026-11-10 10:00:00+01'),
  ('d0000000-0000-4000-8000-000000000012', 'lucky-tote-velours', 'Lucky Tote Velours',
   'Cabas en velours côtelé lilas, poche zippée.',
   'Cette salopette lilas a été raccommodée trois fois avant d''arriver à l''atelier. Ses reprises visibles sont devenues un motif.',
   21900, 'velours', 'c0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000004', 1, true,
   '{"upcycle"}', '{"lucky-tote-velours-1","lucky-tote-velours-2"}', '2026-09-01 10:00:00+02');

-- -----------------------------------------------------------------------------
-- Demandes de personnalisation (vêtement envoyé par un client)
-- -----------------------------------------------------------------------------
INSERT INTO customization_requests (id, image_url, analysis, preview_url, bag_model_id, options, price, status, review_note, created_at, reviewed_at) VALUES
  ('e0000000-0000-4000-8000-000000000001', '/demo/garments/veste-jean-papa.jpg',
   '{"adapte":true,"matiere":"jean","couleurs":["indigo","bleu delave"],"etat":"bon","defauts":["usure aux coudes"],"surface_cm2":5200,"modeles_compatibles":["lucky-denim","lucky-hobo","lucky-baguette","lucky-tote"],"raison":"Jean épais en bon état, surface suffisante pour tous les modèles.","confiance":0.93}',
   NULL, 'b0000000-0000-4000-8000-000000000001',
   '{"anses":"bandouliere","details":["poche avant conservee","surpiqures orange"]}',
   21000, 'ordered', 'Super pièce, on garde la poche poitrine.', '2026-10-28 14:10:00+01', '2026-10-29 09:30:00+01'),
  ('e0000000-0000-4000-8000-000000000002', '/demo/garments/robe-velours-lilas.jpg',
   '{"adapte":true,"matiere":"velours","couleurs":["lilas"],"etat":"excellent","defauts":[],"surface_cm2":3100,"modeles_compatibles":["lucky-denim","lucky-hobo","lucky-baguette"],"raison":"Velours souple et sans défaut, idéal pour un hobo.","confiance":0.88}',
   '/demo/previews/robe-velours-lilas-hobo.jpg', 'b0000000-0000-4000-8000-000000000002',
   '{"anses":"chaine","details":["doublure satin lilas"]}',
   17900, 'approved', 'Validé, en attente de commande.', '2026-11-05 11:00:00+01', '2026-11-06 10:15:00+01'),
  ('e0000000-0000-4000-8000-000000000003', '/demo/garments/tshirt-troue.jpg',
   '{"adapte":false,"matiere":"coton","couleurs":["blanc"],"etat":"abime","defauts":["trous multiples","taches"],"surface_cm2":900,"modeles_compatibles":[],"raison":"Jersey trop fin et trop abîmé, surface insuffisante.","confiance":0.81}',
   NULL, 'b0000000-0000-4000-8000-000000000003',
   '{"anses":"courte","details":[]}',
   12000, 'rejected', 'Désolées, le tissu ne tiendrait pas à l''usage.', '2026-11-07 16:45:00+01', '2026-11-08 09:00:00+01'),
  ('e0000000-0000-4000-8000-000000000004', '/demo/garments/manteau-tweed-mamie.jpg',
   '{"adapte":true,"matiere":"tweed","couleurs":["rose poudre","creme"],"etat":"bon","defauts":["doublure dechiree"],"surface_cm2":6400,"modeles_compatibles":["lucky-denim","lucky-hobo","lucky-baguette","lucky-tote"],"raison":"Tweed de belle qualité, la doublure sera remplacée.","confiance":0.9}',
   NULL, 'b0000000-0000-4000-8000-000000000004',
   '{"anses":"longue","details":["boutons dores d origine","poche interieure zippee"]}',
   26900, 'pending_review', NULL, '2026-11-14 19:20:00+01', NULL),
  ('e0000000-0000-4000-8000-000000000005', '/demo/garments/jupe-foulard.jpg',
   '{"adapte":true,"matiere":"motif","couleurs":["vert","orange","lilas"],"etat":"bon","defauts":["petit accroc"],"surface_cm2":1800,"modeles_compatibles":["lucky-baguette"],"raison":"Imprimé fort, surface juste suffisante pour une baguette.","confiance":0.74}',
   NULL, 'b0000000-0000-4000-8000-000000000003',
   '{"anses":"chaine","details":["fermoir dore"]}',
   14900, 'pending_review', NULL, '2026-11-15 21:05:00+01', NULL);

-- -----------------------------------------------------------------------------
-- Commandes (livraison offerte dès 100 € : 0 si sous-total >= 10000, sinon 690)
-- -----------------------------------------------------------------------------
INSERT INTO orders (id, user_id, email, customer_name, country, subtotal, shipping, total, status, stripe_session_id, created_at, updated_at) VALUES
  -- Commande livrée de Camille : deux sacs du catalogue
  ('f0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000002', 'camille.dubois@example.fr', 'Camille Dubois', 'FR',
   34800, 0, 34800, 'delivered', 'cs_test_demo_0001', '2026-10-01 12:00:00+02', '2026-10-06 15:00:00+02'),
  -- Commande invitée payée, en attente d'expédition
  ('f0000000-0000-4000-8000-000000000002', NULL, 'jules.moreau@example.fr', 'Jules Moreau', 'BE',
   12900, 0, 12900, 'paid', 'cs_test_demo_0002', '2026-11-12 09:30:00+01', '2026-11-12 09:32:00+01'),
  -- Commande de personnalisation : l'atelier attend le vêtement
  ('f0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000002', 'camille.dubois@example.fr', 'Camille Dubois', 'FR',
   21000, 0, 21000, 'awaiting_garment', 'cs_test_demo_0003', '2026-10-29 18:00:00+01', '2026-10-29 18:05:00+01');

INSERT INTO order_items (id, order_id, kind, product_id, customization_id, name, unit_price, quantity) VALUES
  ('10000000-0000-4000-8000-000000000001', 'f0000000-0000-4000-8000-000000000001', 'product', 'd0000000-0000-4000-8000-000000000001', NULL, 'Lucky Denim Indigo', 14900, 1),
  ('10000000-0000-4000-8000-000000000002', 'f0000000-0000-4000-8000-000000000001', 'product', 'd0000000-0000-4000-8000-000000000010', NULL, 'Lucky Tote Denim', 19900, 1),
  ('10000000-0000-4000-8000-000000000003', 'f0000000-0000-4000-8000-000000000002', 'product', 'd0000000-0000-4000-8000-000000000007', NULL, 'Lucky Baguette Vichy', 12900, 1),
  ('10000000-0000-4000-8000-000000000004', 'f0000000-0000-4000-8000-000000000003', 'customization', NULL, 'e0000000-0000-4000-8000-000000000001', 'Lucky Denim sur mesure (veste en jean)', 21000, 1);

-- -----------------------------------------------------------------------------
-- Historique des statuts (insérés dans l'ordre chronologique)
-- -----------------------------------------------------------------------------
INSERT INTO order_status_history (id, order_id, from_status, to_status, changed_at) VALUES
  ('20000000-0000-4000-8000-000000000001', 'f0000000-0000-4000-8000-000000000001', NULL,              'pending_payment', '2026-10-01 12:00:00+02'),
  ('20000000-0000-4000-8000-000000000002', 'f0000000-0000-4000-8000-000000000001', 'pending_payment', 'paid',            '2026-10-01 12:02:00+02'),
  ('20000000-0000-4000-8000-000000000003', 'f0000000-0000-4000-8000-000000000001', 'paid',            'shipped',         '2026-10-03 10:00:00+02'),
  ('20000000-0000-4000-8000-000000000004', 'f0000000-0000-4000-8000-000000000001', 'shipped',         'delivered',       '2026-10-06 15:00:00+02'),
  ('20000000-0000-4000-8000-000000000005', 'f0000000-0000-4000-8000-000000000002', NULL,              'pending_payment', '2026-11-12 09:30:00+01'),
  ('20000000-0000-4000-8000-000000000006', 'f0000000-0000-4000-8000-000000000002', 'pending_payment', 'paid',            '2026-11-12 09:32:00+01'),
  ('20000000-0000-4000-8000-000000000007', 'f0000000-0000-4000-8000-000000000003', NULL,              'pending_payment', '2026-10-29 18:00:00+01'),
  ('20000000-0000-4000-8000-000000000008', 'f0000000-0000-4000-8000-000000000003', 'pending_payment', 'paid',            '2026-10-29 18:03:00+01'),
  ('20000000-0000-4000-8000-000000000009', 'f0000000-0000-4000-8000-000000000003', 'paid',            'awaiting_garment','2026-10-29 18:05:00+01');

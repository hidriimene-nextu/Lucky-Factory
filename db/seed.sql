-- =============================================================================
-- Lucky Factory: demo data (PostgreSQL 16)
-- -----------------------------------------------------------------------------
-- Run right after db/schema.sql (which drops and recreates the tables):
--   psql "$DATABASE_URL" -f db/schema.sql -f db/seed.sql
-- Deterministic script: every id is a fixed UUID, so replaying
-- schema + seed always yields exactly the same data.
-- Amounts are in euro cents.
-- UUID prefixes: a = users, b = bag_models, c = fabrics, d = products,
-- e = customization_requests, f = orders, 1 = order_items, 2 = status history.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Users: one workshop admin and one customer
-- -----------------------------------------------------------------------------
INSERT INTO users (id, email, name, role, created_at) VALUES
  ('a0000000-0000-4000-8000-000000000001', 'atelier@luckyfactory.fr', 'Lucie Martin', 'admin',  '2026-01-05 09:00:00+01'),
  ('a0000000-0000-4000-8000-000000000002', 'camille.dubois@example.fr', 'Camille Dubois', 'client', '2026-03-12 18:24:00+01');

-- -----------------------------------------------------------------------------
-- Bag models (patterns)
-- -----------------------------------------------------------------------------
-- Prix de base à 250 € pour les quatre modèles : la personnalisation ("Create
-- your bag") ne propose plus de choisir la forme (elle est désormais unique),
-- seuls les détails (DETAIL_PRICES, @lf/core/pricing) s'ajoutent en supplément.
INSERT INTO bag_models (id, slug, name, description, base_price, width_cm, height_cm, depth_cm, min_fabric_cm2, handle_options, image_key) VALUES
  ('b0000000-0000-4000-8000-000000000001', 'lucky-denim', 'Lucky Denim',
   'Our signature bag: a structured shoulder bag designed to showcase reclaimed denim at its best.',
   25000, 30, 22, 10, 2400, '{"courte","longue","bandouliere"}', 'model-lucky-denim'),
  ('b0000000-0000-4000-8000-000000000002', 'lucky-hobo', 'Lucky Hobo',
   'A soft half-moon silhouette with a Y2K spirit, gathered and ruched, made to tuck neatly under the arm.',
   25000, 34, 24, 8, 2600, '{"courte","chaine"}', 'model-lucky-hobo'),
  ('b0000000-0000-4000-8000-000000000003', 'lucky-baguette', 'Lucky Baguette',
   'The retro mini baguette, the perfect companion for evenings out in Bordeaux.',
   25000, 26, 13, 6, 1300, '{"courte","chaine","bandouliere"}', 'model-lucky-baguette'),
  ('b0000000-0000-4000-8000-000000000004', 'lucky-tote', 'Lucky Tote',
   'The roomy everyday tote, large enough to carry a 14-inch laptop.',
   25000, 40, 35, 12, 4200, '{"courte","longue"}', 'model-lucky-tote');

-- -----------------------------------------------------------------------------
-- Upcycled fabrics: 9 fabrics covering the 8 materials other than "autre", 3 rarity tiers
-- -----------------------------------------------------------------------------
INSERT INTO fabrics (id, slug, name, material, tier, color, story, origin) VALUES
  ('c0000000-0000-4000-8000-000000000001', 'jean-brut-501', 'Raw 501 Denim', 'jean', 'standard', 'indigo',
   'A pair of 501s worn to the thread by a student in the Chartrons, the knees softly faded by the years.', 'Croix-Rouge clothing drive, Bordeaux'),
  ('c0000000-0000-4000-8000-000000000002', 'jean-delave-y2k', 'Y2K Stonewash Denim', 'jean', 'rare', 'glacier blue',
   'Low-rise baggy jeans from the early 2000s, stonewashed and present at every party of the era.', 'Vintage store, Saint-Michel'),
  ('c0000000-0000-4000-8000-000000000003', 'velours-lilas', 'Lilac Corduroy', 'velours', 'rare', 'lilac',
   'Lilac corduroy dungarees, worn through an entire winter among the vineyards of the Entre-deux-Mers.', 'Flea market in Caudéran'),
  ('c0000000-0000-4000-8000-000000000004', 'tweed-bouclette', 'Pink Boucle Tweed', 'tweed', 'precieux', 'powder pink',
   'A tailored boucle tweed jacket from the 1990s, inherited from a grandmother in Bordeaux.', 'Donated by a customer'),
  ('c0000000-0000-4000-8000-000000000005', 'daim-camel', 'Camel Suede', 'daim', 'precieux', 'camel',
   'A fringed 1970s suede jacket, found at the bottom of a trunk at the Marché des Capucins.', 'Marché des Capucins'),
  ('c0000000-0000-4000-8000-000000000006', 'lin-ecru', 'Ecru Linen', 'lin', 'standard', 'ecru',
   'A rumpled linen shirt that spent whole summers on the beaches of Cap Ferret.', 'Croix-Rouge clothing drive, Bordeaux'),
  ('c0000000-0000-4000-8000-000000000007', 'coton-vichy', 'Gingham Cotton', 'coton', 'standard', 'blue and white',
   'A gingham picnic dress that witnessed many lazy Sundays in the Parc Bordelais.', 'Emmaüs Bègles'),
  ('c0000000-0000-4000-8000-000000000008', 'simili-noir', 'Black Faux Leather', 'simili-cuir', 'standard', 'black',
   'A faux leather biker jacket that thrummed through every gig at the Rocher de Palmer.', 'Vintage store, Saint-Michel'),
  ('c0000000-0000-4000-8000-000000000009', 'foulard-papillons', 'Butterfly Print Scarf', 'motif', 'rare', 'multicolour',
   'A large butterfly-print scarf, brought back from a trip to Biarritz in 2003.', 'Flea market in Caudéran');

-- -----------------------------------------------------------------------------
-- Catalogue products (one-of-a-kind pieces or small runs)
-- One-of-a-kind pieces already sold (orders below) have stock 0.
-- -----------------------------------------------------------------------------
INSERT INTO products (id, slug, name, description, story, price, material, fabric_id, bag_model_id, stock, is_unique, badges, image_keys, created_at) VALUES
  ('d0000000-0000-4000-8000-000000000001', 'lucky-denim-indigo', 'Lucky Denim Indigo',
   'Our signature bag in raw indigo denim, finished with contrast orange topstitching.',
   'These 501s saw a Chartrons student through five years of university. Their back pockets now live on as the inside pocket of the bag.',
   14900, 'jean', 'c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 0, true,
   '{"upcycle"}', '{"lucky-denim-indigo-1","lucky-denim-indigo-2","lucky-denim-indigo-3","lucky-denim-indigo-4","lucky-denim-indigo-5"}', '2026-06-02 10:00:00+02'),
  ('d0000000-0000-4000-8000-000000000002', 'lucky-denim-glacier', 'Lucky Denim Glacier',
   'Y2K stonewash denim with a polished silver chain strap.',
   'These low-rise baggies danced through every club in Bordeaux in the early 2000s. Their one-off fade can never be reproduced.',
   16900, 'jean', 'c0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000001', 1, true,
   '{"nouveaute","upcycle"}', '{"lucky-denim-glacier-1","lucky-denim-glacier-2"}', '2026-10-20 10:00:00+02'),
  ('d0000000-0000-4000-8000-000000000003', 'lucky-hobo-lilas', 'Lucky Hobo Lilac',
   'A ruched hobo in lilac corduroy, lined in soft satin.',
   'These lilac dungarees lived through a winter of harvests in the Entre-deux-Mers. Their straps were reworked into the handle.',
   15900, 'velours', 'c0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000002', 1, true,
   '{"nouveaute","edition-limitee"}', '{"lucky-hobo-lilas-1","lucky-hobo-lilas-2"}', '2026-10-25 10:00:00+02'),
  ('d0000000-0000-4000-8000-000000000004', 'lucky-baguette-tweed', 'Lucky Baguette Tweed',
   'A mini baguette in pink boucle tweed with a gold-tone clasp.',
   'This tailored jacket was worn to every family wedding for twenty years. Its gilt buttons now adorn the flap.',
   22900, 'tweed', 'c0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000003', 1, true,
   '{"edition-limitee"}', '{"lucky-baguette-tweed-1","lucky-baguette-tweed-2","lucky-baguette-tweed-3","lucky-baguette-tweed-4","lucky-baguette-tweed-5","lucky-baguette-tweed-6"}', '2026-09-15 10:00:00+02'),
  ('d0000000-0000-4000-8000-000000000005', 'lucky-hobo-camel', 'Lucky Hobo Camel',
   'A camel suede hobo that keeps the original fringing of the jacket.',
   'This fringed jacket toured the festivals of the 1970s. It slept in a trunk at the Marché des Capucins before being reborn.',
   24900, 'daim', 'c0000000-0000-4000-8000-000000000005', 'b0000000-0000-4000-8000-000000000002', 1, true,
   '{"edition-limitee","upcycle"}', '{"lucky-hobo-camel-1","lucky-hobo-camel-2","lucky-hobo-camel-3","lucky-hobo-camel-4","lucky-hobo-camel-5"}', '2026-08-30 10:00:00+02'),
  ('d0000000-0000-4000-8000-000000000006', 'lucky-tote-lin', 'Lucky Tote Linen',
   'A generous ecru linen tote, made for long summer days.',
   'This linen shirt spent entire summers on the beaches of Cap Ferret. Its collar became the piping on the handles.',
   18000, 'lin', 'c0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000004', 2, false,
   '{"upcycle"}', '{"lucky-tote-lin-1","lucky-tote-lin-2"}', '2026-05-10 10:00:00+02'),
  ('d0000000-0000-4000-8000-000000000007', 'lucky-baguette-vichy', 'Lucky Baguette Gingham',
   'A gingham cotton baguette with an easy picnic spirit.',
   'This gingham dress watched the Sundays roll by in the Parc Bordelais. Its tie belt now serves as the crossbody strap.',
   12900, 'coton', 'c0000000-0000-4000-8000-000000000007', 'b0000000-0000-4000-8000-000000000003', 0, true,
   '{"nouveaute"}', '{"lucky-baguette-vichy-1","lucky-baguette-vichy-2"}', '2026-11-02 10:00:00+01'),
  ('d0000000-0000-4000-8000-000000000008', 'lucky-denim-rock', 'Lucky Denim Rock',
   'The Lucky Denim cut in black faux leather, with a silver zip.',
   'This biker jacket thrummed through every gig at the Rocher de Palmer. Its original zips have been kept intact.',
   15900, 'simili-cuir', 'c0000000-0000-4000-8000-000000000008', 'b0000000-0000-4000-8000-000000000001', 1, true,
   '{"upcycle"}', '{"lucky-denim-rock-1","lucky-denim-rock-2","lucky-denim-rock-3","lucky-denim-rock-4"}', '2026-07-01 10:00:00+02'),
  ('d0000000-0000-4000-8000-000000000009', 'lucky-baguette-papillons', 'Lucky Baguette Butterfly',
   'A baguette made from a butterfly-print scarf, on a lilac chain.',
   'This scarf came back from Biarritz in the summer of 2003 and was tied onto dozens of bags. Today it finally flies on its own wings.',
   13900, 'motif', 'c0000000-0000-4000-8000-000000000009', 'b0000000-0000-4000-8000-000000000003', 1, true,
   '{"nouveaute","edition-limitee"}', '{"lucky-baguette-papillons-1","lucky-baguette-papillons-2","lucky-baguette-papillons-3","lucky-baguette-papillons-4","lucky-baguette-papillons-5"}', '2026-11-08 10:00:00+01'),
  ('d0000000-0000-4000-8000-000000000010', 'lucky-tote-denim', 'Lucky Tote Denim',
   'A patchwork tote pieced together from raw denim jeans.',
   'This tote brings together three pairs of 501s collected by the Croix-Rouge in Bordeaux. Each pocket tells the story of a different owner.',
   19900, 'jean', 'c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000004', 0, true,
   '{"upcycle"}', '{"lucky-tote-denim-1","lucky-tote-denim-2"}', '2026-04-18 10:00:00+02'),
  ('d0000000-0000-4000-8000-000000000011', 'lucky-hobo-glacier', 'Lucky Hobo Glacier',
   'A studded, ruched hobo in Y2K stonewash denim with a short handle.',
   'These low-rise jeans were thrifted near Saint-James after a life of nights out. Their glacier-blue fade gives the bag all its charm.',
   14900, 'jean', 'c0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000002', 1, true,
   '{"nouveaute"}', '{"lucky-hobo-glacier-1","lucky-hobo-glacier-2"}', '2026-11-10 10:00:00+01'),
  ('d0000000-0000-4000-8000-000000000012', 'lucky-tote-velours', 'Lucky Tote Velvet',
   'A soft velvet tote with a zipped pocket.',
   'These lilac dungarees were mended three times before reaching the workshop. Their visible repairs have become a pattern of their own.',
   21900, 'velours', 'c0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000004', 1, true,
   '{"upcycle"}', '{"lucky-tote-velours-1","lucky-tote-velours-2"}', '2026-09-01 10:00:00+02');

-- -----------------------------------------------------------------------------
-- Customization requests (garment sent in by a customer)
-- -----------------------------------------------------------------------------
INSERT INTO customization_requests (id, image_url, analysis, preview_url, bag_model_id, options, price, status, review_note, created_at, reviewed_at) VALUES
  ('e0000000-0000-4000-8000-000000000001', '/demo/garments/veste-jean-papa.jpg',
   '{"adapte":true,"matiere":"jean","couleurs":["indigo","faded blue"],"etat":"bon","defauts":["wear at the elbows"],"surface_cm2":5200,"modeles_compatibles":["lucky-denim","lucky-hobo","lucky-baguette","lucky-tote"],"raison":"Heavyweight denim in good condition, with enough surface for every model.","confiance":0.93}',
   NULL, 'b0000000-0000-4000-8000-000000000001',
   '{"anses":"bandouliere","details":["front pocket kept","orange topstitching"]}',
   21000, 'ordered', 'Great piece, we are keeping the chest pocket.', '2026-10-28 14:10:00+01', '2026-10-29 09:30:00+01'),
  ('e0000000-0000-4000-8000-000000000002', '/demo/garments/robe-velours-lilas.jpg',
   '{"adapte":true,"matiere":"velours","couleurs":["lilac"],"etat":"excellent","defauts":[],"surface_cm2":3100,"modeles_compatibles":["lucky-denim","lucky-hobo","lucky-baguette"],"raison":"Supple, flawless velvet, ideal for a hobo.","confiance":0.88}',
   '/demo/previews/robe-velours-lilas-hobo.jpg', 'b0000000-0000-4000-8000-000000000002',
   '{"anses":"chaine","details":["lilac satin lining"]}',
   17900, 'approved', 'Approved, awaiting the order.', '2026-11-05 11:00:00+01', '2026-11-06 10:15:00+01'),
  ('e0000000-0000-4000-8000-000000000003', '/demo/garments/tshirt-troue.jpg',
   '{"adapte":false,"matiere":"coton","couleurs":["white"],"etat":"abime","defauts":["multiple holes","stains"],"surface_cm2":900,"modeles_compatibles":[],"raison":"The jersey is too thin and too worn, and the surface is insufficient.","confiance":0.81}',
   NULL, 'b0000000-0000-4000-8000-000000000003',
   '{"anses":"courte","details":[]}',
   12000, 'rejected', 'Sorry, the fabric would not hold up to everyday use.', '2026-11-07 16:45:00+01', '2026-11-08 09:00:00+01'),
  ('e0000000-0000-4000-8000-000000000004', '/demo/garments/manteau-tweed-mamie.jpg',
   '{"adapte":true,"matiere":"tweed","couleurs":["powder pink","cream"],"etat":"bon","defauts":["torn lining"],"surface_cm2":6400,"modeles_compatibles":["lucky-denim","lucky-hobo","lucky-baguette","lucky-tote"],"raison":"Beautiful quality tweed; the lining will be replaced.","confiance":0.9}',
   NULL, 'b0000000-0000-4000-8000-000000000004',
   '{"anses":"longue","details":["original gilt buttons","zipped inside pocket"]}',
   26900, 'pending_review', NULL, '2026-11-14 19:20:00+01', NULL),
  ('e0000000-0000-4000-8000-000000000005', '/demo/garments/jupe-foulard.jpg',
   '{"adapte":true,"matiere":"motif","couleurs":["green","orange","lilac"],"etat":"bon","defauts":["small snag"],"surface_cm2":1800,"modeles_compatibles":["lucky-baguette"],"raison":"A bold print, with just enough surface for a baguette.","confiance":0.74}',
   NULL, 'b0000000-0000-4000-8000-000000000003',
   '{"anses":"chaine","details":["gold-tone clasp"]}',
   14900, 'pending_review', NULL, '2026-11-15 21:05:00+01', NULL);

-- -----------------------------------------------------------------------------
-- Orders (free shipping from EUR 100: 0 if subtotal >= 10000, otherwise 690)
-- -----------------------------------------------------------------------------
INSERT INTO orders (id, user_id, email, customer_name, country, subtotal, shipping, total, status, stripe_session_id, created_at, updated_at) VALUES
  -- Camille's delivered order: two catalogue bags
  ('f0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000002', 'camille.dubois@example.fr', 'Camille Dubois', 'FR',
   34800, 0, 34800, 'delivered', 'cs_test_demo_0001', '2026-10-01 12:00:00+02', '2026-10-06 15:00:00+02'),
  -- Paid guest order, awaiting shipment
  ('f0000000-0000-4000-8000-000000000002', NULL, 'jules.moreau@example.fr', 'Jules Moreau', 'BE',
   12900, 0, 12900, 'paid', 'cs_test_demo_0002', '2026-11-12 09:30:00+01', '2026-11-12 09:32:00+01'),
  -- Customization order: the workshop is waiting for the garment
  ('f0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000002', 'camille.dubois@example.fr', 'Camille Dubois', 'FR',
   21000, 0, 21000, 'awaiting_garment', 'cs_test_demo_0003', '2026-10-29 18:00:00+01', '2026-10-29 18:05:00+01');

INSERT INTO order_items (id, order_id, kind, product_id, customization_id, name, unit_price, quantity) VALUES
  ('10000000-0000-4000-8000-000000000001', 'f0000000-0000-4000-8000-000000000001', 'product', 'd0000000-0000-4000-8000-000000000001', NULL, 'Lucky Denim Indigo', 14900, 1),
  ('10000000-0000-4000-8000-000000000002', 'f0000000-0000-4000-8000-000000000001', 'product', 'd0000000-0000-4000-8000-000000000010', NULL, 'Lucky Tote Denim', 19900, 1),
  ('10000000-0000-4000-8000-000000000003', 'f0000000-0000-4000-8000-000000000002', 'product', 'd0000000-0000-4000-8000-000000000007', NULL, 'Lucky Baguette Gingham', 12900, 1),
  ('10000000-0000-4000-8000-000000000004', 'f0000000-0000-4000-8000-000000000003', 'customization', NULL, 'e0000000-0000-4000-8000-000000000001', 'Custom Lucky Denim (denim jacket)', 21000, 1);

-- -----------------------------------------------------------------------------
-- Status history (inserted in chronological order)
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

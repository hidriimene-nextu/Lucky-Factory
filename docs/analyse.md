# Lucky Factory — analyse du besoin

Sources : cours LXP, thèse professionnelle, pitch deck, charte graphique (projet Claude « LXP Projet »).

## 1. Le besoin
E-commerce B2C de sacs premium upcyclés. Positionnement : « le luxe émotionnel circulaire », premium accessible.
- Collection : sacs signature 120–180 €, éditions limitées 180–250 €
- Personnalisation : simple 120–180 €, sur-mesure 180–300 €, pièce émotionnelle 300 €+
- Matières : jean, velours, daim, coton, tweed, lin, simili cuir, motifs
- Vêtements acceptés : veste, blazer, trench, jean, chemise, tissu ancien
- Livraison : France 5–8 € (offerte dès 100 €), Europe 8–15 €, point relais
- Objectif année 1 : ~730 commandes, panier moyen 185 €, CA 135 k€

## 2. Fonctionnalités MVP
| Bloc | Indispensable | Plus tard |
|---|---|---|
| Boutique | Catalogue, fiche produit, panier, paiement, histoire du tissu | Avis clients, éditions limitées |
| Personnalisation | Upload photo, analyse IA, choix modèle/anses/détails, aperçu IA, commande | Historique des créations |
| Compte | Connexion, suivi de commande | Favoris, parrainage |
| Back-office | Validation humaine des aperçus, statuts de commande (vêtement reçu → fabrication → expédié), catalogue | Statistiques |
| Contenu | Notre histoire, Engagements, newsletter | Journal |

## 3. Pipeline IA
1. **Analyse** (Claude vision) → JSON strict : `adapte` (bool), `matiere`, `couleurs`, `etat`, `defauts`, `surface_utilisable_estimee`, `modeles_compatibles`, `raison`.
2. **Aperçu** (GPT Image / Replicate) : photo du vêtement + modèle de sac → image de prévisualisation.
3. **Validation humaine** dans le back-office avant fabrication.
Risques : mauvaise estimation de la qualité ou de la quantité de tissu → toujours afficher l'aperçu comme indicatif et faire valider par l'atelier.

## 4. Feuille de route
1. Cadrage (décisions en attente dans `CLAUDE.md`)
2. Setup : repo GitHub, Supabase, Stripe test, Vercel, monorepo
3. Design system (`packages/ui`)
4. Schéma de données (produits, tissus, modèles, commandes, demandes de personnalisation, utilisateurs)
5. En parallèle : boutique + Stripe / module IA / auth + compte
6. Parcours de personnalisation (assemble IA + modèles + paiement)
7. Back-office
8. Finitions : PWA, SEO, pages légales (CGV, mentions, RGPD), tests e2e
9. Mise en ligne (validation humaine), puis app Expo si besoin

## 5. Incohérences relevées dans les documents
- Deux DA : maquette du pitch (beige, serif) vs charte du 10/11 (denim/lilas, Y2K) → la charte fait foi.
- Prix maquette 69–79 € vs business plan 120–250 €.
- Personnalisation annoncée « N+3 » dans la thèse mais cœur du MVP dans le cours.
- Panier moyen 185 € (thèse) vs 200 € (deck).

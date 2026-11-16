# Lucky Factory — règles du projet

## Le projet
Marque bordelaise de sacs premium upcyclés (120–250 €), cible 20–30 ans urbains.
Deux parcours :
- **A. Boutique** : découvrir la collection → acheter → recevoir le sac.
- **B. Personnalisation** : photo du vêtement → analyse IA du tissu → choix du modèle → aperçu IA → paiement → envoi du vêtement → fabrication → envoi du sac.
Le différenciateur = l'aperçu IA avant fabrication. Un humain valide chaque aperçu avant production.
Analyse complète : `docs/analyse.md`.

## Stack
- TypeScript partout, monorepo Turborepo (pnpm ou npm workspaces)
- `apps/web` : Next.js (App Router) + Tailwind CSS, PWA
- `apps/mobile` : Expo (phase 2)
- `packages/ui` (design system), `packages/core` (types, schémas Zod, prix, statuts), `packages/ai` (analyse + aperçu), `packages/db` (Supabase)
- Supabase (Postgres, Auth, Storage), Stripe (mode test d'abord), Vercel
- IA : Claude (vision → JSON structuré validé par Zod) ; GPT Image ou Replicate (aperçu)
- Les clés API restent côté serveur, jamais dans le code client ni dans git (`.env.local`).

## Direction artistique (charte du 10/11/2026 — fait foi)
- Couleurs : Bleu denim `#122C40` (primaire), Bleu poudré `#C8D6EA`, Ivoire `#F5F1EB` (fond), Argent `#D9D9DD`, Lilas `#C6B5E5` (accent)
- Typo : Neue Haas Grotesk Display (titres — licence payante, à confirmer, sinon équivalent gratuit) ; Space Grotesk (texte)
- Ambiance : mode, lumineuse, urbaine, Y2K revisitée, premium. Éléments chromés (étoile, cœur, fleur), motifs denim / holographique / satin argent.
- Composants : bouton plein denim arrondi « Ajouter au panier → », bouton contour « Personnaliser ✦ », badges pilule lilas (NOUVEAUTÉ, UPCYCLÉ, ÉDITION LIMITÉE).
- Ton : premium, chaleureux, émotionnel. Interface en français.

## Conventions
- Composants React en PascalCase, fichiers utilitaires en kebab-case.
- Toute donnée externe (formulaire, réponse IA, webhook) est validée avec Zod.
- Tests : Vitest (unitaires), Playwright (bout en bout).
- Pour les gros chantiers multi-modules : utiliser le skill `task-graph` (`.claude/skills/task-graph/`).
- Commits et merges : faits par l'humain.

## Décisions en attente
- [ ] Démo jury (Stripe test, catalogue fictif) ou vrai lancement 2027 ?
- [ ] Licence Neue Haas Grotesk ou police de remplacement
- [ ] Prix réels du catalogue (la maquette du pitch affiche 69–79 €, le business plan 120–250 €)
- [ ] Modèle d'image retenu pour les aperçus

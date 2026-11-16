# Photos Lucky Factory

Déposez dans ce dossier les photos produits et mannequins à contrôler avant
leur mise en ligne. Formats acceptés : `.jpg`, `.jpeg`, `.png`, `.webp`.

## Critères de qualité

| Verdict        | Condition                                                                 |
| -------------- | ------------------------------------------------------------------------- |
| `ok`           | côté le plus court ≥ 1200 px et netteté ≥ 100                              |
| `a-ameliorer`  | côté le plus court entre 600 et 1199 px, ou netteté < 100 (image floue)    |
| `a-regenerer`  | côté le plus court < 600 px : la photo est inutilisable en l'état          |

La netteté correspond à la variance du laplacien de l'image en niveaux de gris :
plus la valeur est élevée, plus l'image est nette.

## Commandes

```bash
npm run images:check            # analyse assets/photos
npm run images:check mon/dossier  # analyse un autre dossier
```

La commande affiche un tableau récapitulatif et écrit dans le dossier analysé :

- `report.json` : le détail de chaque photo (dimensions, poids, netteté, verdict, raisons) ;
- `<nom>.upscaled.webp` : pour les photos « à améliorer », une version agrandie x2
  via Replicate (Real-ESRGAN par défaut, modifiable avec `REPLICATE_UPSCALE_MODEL`).
  Sans `REPLICATE_API_TOKEN` (mode simulé), aucun agrandissement n'est réalisé ;
- `regenerate.json` : la liste (sans doublon) des photos « à régénérer ».
  Cette liste alimente ensuite `npm run images`, qui produit de nouveaux visuels.

Les fichiers `*.upscaled.webp` sont ignorés lors des analyses suivantes.

# Lisapp

Des petits jeux de logique, sans pub, pour Lisa. App web installable (PWA) : sur iPhone, ouvrir le lien dans Safari → Partager → « Sur l'écran d'accueil ».

## Jeux

| Jeu | Niveaux | Garantie |
|---|---|---|
| Nonogramme | 10×10 puis 15×15, de plus en plus clairsemés | solution unique, sans deviner |
| Nonogramme difficile | 20 défis 15×15, tous ouverts | solution unique ; impossible ligne par ligne, demande du raisonnement par contradiction (sans deviner) |
| Sudoku | 4 difficultés au choix (Facile, Moyen, Difficile, Expert), chacune infinie | notée comme dans les livres : technique la plus dure nécessaire (singletons → paires → X-Wing…) |
| Tri de couleurs | 3 à 12 couleurs | toujours faisable (vérifié par un solveur) |
| Reines | 7×7 à 11×11 | solution unique |
| Démineur | 8×10 à 10×16 | jamais besoin de deviner |
| 2048 | une partie continue, score et meilleur score ; XP à chaque palier (128, 256…) | — |

Chaque niveau est généré à partir de son numéro (le niveau 237 est toujours le même) et vérifié par un solveur : il a une seule solution et se résout sans deviner.

## Développement

```bash
npm install
npm run dev        # serveur local
npx vitest run     # tests des générateurs et solveurs de chaque jeu
npm run build      # version de production dans dist/
```

Les défis du nonogramme difficile ont été choisis avec `node scripts/find-hard-nonograms.ts <secondes> <fichier.json> <graine>`.

Pour publier sous un sous-dossier (ex. GitHub Pages) : `BASE_PATH=/Lisapp/ npm run build`.

## Structure

- `src/games/<jeu>/` : générateur, solveur et écran de chaque jeu
- `src/lib/store.ts` : sauvegarde de la progression (sur le téléphone)
- `src/lib/xp.ts` : niveaux et XP
- `src/screens/` : accueil, liste des niveaux, écran de jeu commun (chrono, pause, victoire)

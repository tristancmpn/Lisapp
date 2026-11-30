# Lisapp

Des petits jeux de logique, sans pub, pour Lisa. App web installable (PWA) : sur iPhone, ouvrir le lien dans Safari → Partager → « Sur l'écran d'accueil ».

## Jeux

| Jeu | État |
|---|---|
| Nonogramme | ✅ jouable : niveaux infinis, 24 dessins faits main puis motifs générés |
| Sudoku, Tri de couleurs, Reines, Démineur, 2048 | à venir |

Chaque niveau est généré à partir de son numéro (le niveau 237 est toujours le même) et vérifié par un solveur : il a une seule solution et se résout sans deviner.

## Développement

```bash
npm install
npm run dev        # serveur local
npx vitest run     # tests (solveur, dessins, 160 niveaux générés)
npm run build      # version de production dans dist/
```

Pour publier sous un sous-dossier (ex. GitHub Pages) : `BASE_PATH=/Lisapp/ npm run build`.

## Structure

- `src/games/<jeu>/` : générateur, solveur et écran de chaque jeu
- `src/lib/store.ts` : sauvegarde de la progression (sur le téléphone)
- `src/lib/xp.ts` : niveaux et XP
- `src/screens/` : accueil, liste des niveaux, écran de jeu commun (chrono, pause, victoire)

# L'Usine Harmonique

Jeu d'automatisation musicale dans le navigateur : construis une usine qui extrait des Notes et des Mesures, les assemble dans des Imprimeurs et les joue en les livrant au bloc central.

**Jouer :** https://thomrick.github.io/usine-harmonique/ — installable comme application (PWA) sur mobile, en paysage. Au doigt : toucher pour poser, glisser pour tracer, deux doigts pour déplacer et zoomer, outil « Régler » pour tourner ou supprimer une machine.

**Langues :** français et anglais. Le jeu suit la langue du navigateur (anglais si elle n'est pas traduite) ; le sélecteur du menu d'accueil et du jeu la change à tout moment. Pour en ajouter une : un catalogue dans `src/i18n/` (sur le modèle de `en.ts`), déclaré dans `locale.ts` et `index.ts`.

## Développement

```sh
npm install
npm run dev        # serveur de développement
npm test           # tests Vitest de la simulation
npm run typecheck  # vérification TypeScript
npm run build      # build de production dans dist/
```

TypeScript, Vite, PixiJS, Tone.js. Architecture et règles : [`CLAUDE.md`](./CLAUDE.md) ; game design : [`docs/`](./docs).

## Publication

Chaque push sur `main` est vérifié (types, tests) puis publié sur GitHub Pages par le workflow [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml).

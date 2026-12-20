# L'Usine Harmonique

Jeu d'automatisation musicale dans le navigateur : construis une usine (Sources, tapis, Harmoniseurs, Portes) qui rejoue **« Veilleuse »**, le thème du jeu, une voix après l'autre.

**Jouer :** https://thomrick.github.io/usine-harmonique/ — installable comme application (PWA) sur mobile, en paysage. Au doigt : toucher pour poser, glisser pour tracer, deux doigts pour déplacer et zoomer, outil « Régler » pour les réglages d'une machine.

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

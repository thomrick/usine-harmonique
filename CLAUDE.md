# CLAUDE.md — L'Usine Harmonique

## 1. Vision du Projet
**L'Usine Harmonique** est un jeu navigateur d'automatisation et de création musicale minimaliste (inspiré de *Shapez*, *Mini Metro* et *Electroplankton*).
Le joueur construit une chaîne de production sur une grille 2D (tapis roulants, sources, transformateurs, collecteurs). Chaque machine traite des ressources en rythme : une usine fluide génère une composition musicale harmonieuse, tandis qu'un goulot d'étranglement ou une erreur de routage crée de la dissonance ou des blocages rythmiques.

## 2. Stack Technique
- **Langage** : TypeScript (mode `strict: true` obligatoire, zéro `any`).
- **Build & Dev** : Vite.
- **Rendu 2D** : PixiJS (v8+) — style géométrique, épuré et réactif au rythme.
- **Moteur Audio** : Tone.js — gestion de l'horloge musicale (`Tone.Transport`), synthèse sonore et quantification rythmique.
- **UI / HUD** : HTML/CSS léger (ou Preact) superposé au canvas pour les menus et la sélection d'outils.
- **Tests** : Vitest (obligatoire pour la logique de simulation).

## 3. Architecture & Règles Strictes de Découplage
Le projet est divisé en cinq couches hermétiques sous `src/`. **Toute violation de dépendance est interdite.**

```text
src/
├── core/       # Simulation pure (Grille, Ticks, Tapis, Machines, Recettes, État)
├── audio/      # Moteur Tone.js (Horloge maître, Synthés, Gammes, Effets)
├── render/     # Affichage PixiJS (Grille, Sprites, Interpolation, Ondes/Particules)
├── i18n/       # Textes affichés (français, anglais), détection et changement de langue
├── ui/         # Interface utilisateur (Barre d'outils, Contrôles BPM, Objectifs)
└── main.ts     # Point d'entrée qui connecte les couches via le bus d'événements
```

### Règles d'importation :
1. **`src/core/` est 100 % pur TypeScript** : Il ne doit JAMAIS importer `pixi.js`, `tone`, ni manipuler le `DOM` (`window`, `document`). Il doit pouvoir s'exécuter dans Node.js via Vitest sans mock graphique ou audio.
2. **Horloge Déterministe** : La simulation avance par *ticks* discrets (ex: 16 ticks = 1 mesure de 4 temps, soit 1 tick = 1 double-croche). `core` ne dépend jamais de `requestAnimationFrame` ni du framerate de l'écran.
3. **Communication par Événements Typés** : `core` expose une méthode `step(tick: number): GameEvent[]` (ou un EventEmitter strictement typé). `audio/` et `render/` écoutent ces événements (`MOVE`, `PRINT`, `PLAY`, `BLOCKED`, `LEVEL_COMPLETE`) pour réagir.
4. **Interpolation Visuelle** : `render/` lit l'état courant de `core/` et utilise la progression entre deux ticks (`progress: 0..1`) pour animer fluidement les déplacements sur les tapis à 60+ FPS.

5. **Textes et langues** : tout texte affiché au joueur vient de `src/i18n/` (jamais écrit en dur dans `ui/` ou `render/`), qui n'importe que `core` et ne touche pas au `DOM`. `core` ne connaît aucune langue : une action refusée renvoie un code (`FailReason`), et le nom et la consigne d'un niveau sont dans `src/i18n/fr.ts` et `en.ts`, sous son identifiant. La langue change en cours de partie : un texte persistant s'écrit avec `localized(() => …)` ou se rafraîchit avec `onLocaleChange`.

## 4. Conventions de Code & Bonnes Pratiques
- **Petits fichiers modulaires** : Privilégier des fonctions pures, des types explicites et des fichiers courts (< 200 lignes).
- **Données vs Comportement** : Les définitions des machines, gammes musicales et niveaux doivent être stockées sous forme de configurations typées (ex: `src/core/config/`), faciles à ajuster.
- **Gestion des erreurs** : Pas d'exceptions silencieuses. Si une action joueur est invalide (ex: poser une machine sur une case occupée), retourner un résultat typé `{ ok: false, reason: FailReason, params? }`.

## 5. Workflow de Développement & Tests
À chaque nouvelle fonctionnalité ou modification de règles :
1. **Implémenter d'abord dans `src/core/`** avec les types associés.
2. **Écrire ou mettre à jour les tests unitaires** dans `tests/core/` avec Vitest (ex: vérifier qu'un item avance bien d'une case par tick, qu'un blocage est détecté, qu'une fusion produit la bonne note).
3. **Pour un niveau** : écrire sa solution de référence dans `tests/core/levels/` (voir `docs/04-levels-progression.md`) ; un niveau n'est pas terminé sans elle.
4. **Connecter l'audio (`src/audio/`) et le rendu (`src/render/`)** uniquement une fois la logique validée.
5. **Commandes utiles** :
   - `npm run dev` : Lancer le serveur de développement.
   - `npm run test` : Exécuter la suite de tests Vitest.
   - `npm run typecheck` : Vérifier la compilation TypeScript (`tsc --noEmit`).
6. **Publication** : chaque push sur `main` déclenche `.github/workflows/deploy.yml` (typecheck, tests, build) et publie `dist/` sur GitHub Pages (https://thomrick.github.io/usine-harmonique/). Le build utilise des chemins relatifs (`base: "./"`). PWA : `public/manifest.webmanifest` (paysage, plein écran), `public/sw.js` (hors ligne, enregistré en production seulement), icônes dans `public/icons/`.

## 6. Périmètre & Priorités (Anti-dispersion)
- Toujours privilégier la **lisibilité visuelle** et le **feedback sonore immédiat** plutôt que la complexité graphique.
- Ne pas ajouter de dépendances externes lourdes sans validation explicite.
- Garder les performances fluides : réutiliser les objets graphiques PixiJS (object pooling) et éviter les allocations inutiles dans la boucle de rendu.

## 7. Documentation de Référence (Game Design & Specs)
Avant d'implémenter une mécanique, consulte systématiquement la documentation du projet :
- `docs/01-music-system.md` : Règles harmoniques, structure `MusicNoteToken`, gammes et mapping audio/visuel.
- `docs/02-mvp-specs.md` : **État actuel du jeu** : carte aléatoire, Notes, Mesures et Portées, Imprimeur, Assembleur, Récepteur, Niveaux 1 à 5, ordre de résolution d'un tick.
- `docs/03-audio-engine.md` : Architecture Tone.js, gestion de la polyphonie, bus master et règles anti-saturation.
- `docs/04-levels-progression.md` : Anciens niveaux (en pause), spécifications des machines non proposées (Diviseur, Fusionneur, Boucleur), journal des décisions de design et règle de la solution de référence testée.

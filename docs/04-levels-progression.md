# Progression des Niveaux — L'Usine Harmonique

> **⏸ Anciens niveaux en pause.** Le jeu actuel (deux niveaux : Notes, puis Mesures) est décrit dans [`02-mvp-specs.md`](./02-mvp-specs.md). Les niveaux ci-dessous décrivent l'ancien modèle ; les spécifications du Diviseur, du Fusionneur et du Boucleur restent valides et implémentées.

Après le Niveau 1 « Premier Accord » (voir [`02-mvp-specs.md`](./02-mvp-specs.md)), chaque niveau introduit **une nouvelle machine** qui enrichit à la fois le vocabulaire musical et les mécaniques d'automatisation. Le Niveau 5 sert d'examen et combine les 7 machines.

> Ce document fait foi. Les consignes de game design initiales ont été ajustées pour être cohérentes avec les règles de simulation : voir le [Journal des décisions](#journal-des-décisions).

## Vue d'ensemble de la progression

| Niveau | Titre | Nouvelle Machine | Concept Musical | Concept d'Automatisation |
| --- | --- | --- | --- | --- |
| 2 | Contrepoint | Le Diviseur (Splitter) | Polyphonie à 2 voix & stéréo/alternance | Séparer un flux rapide en deux lignes parallèles |
| 3 | L'Accord Parfait | Le Fusionneur (Chord Combiner) | Harmonie & synchronisation verticale | Synchroniser les longueurs de tapis (timing) |
| 4 | L'Écho Infini | Le Boucleur (Looper / Delay) | Ostinato & canon rythmique | Réinjecter une ressource dans une boucle fermée |
| 5 | La Symphonie Mécanique | *(Synthèse des 7 machines)* | Composition complète (Basse + Arpège + Accord) | Optimisation multi-flux sans goulot |

Chaque niveau rend disponibles toutes les machines posables déjà découvertes (Tapis, Transpositeur, puis Diviseur, Fusionneur, Boucleur).

## Règle générale : une solution de référence testée par niveau

**Aucun niveau n'est considéré comme terminé sans solution de référence vérifiée par Vitest.**

- Chaque niveau possède une solution de référence (`buildLevelN`, `tests/core/levels/solutions.ts`), vérifiée par `tests/core/levels/levels.test.ts`, qui pose la solution attendue (placements des machines), fait tourner la simulation et vérifie que la victoire est atteinte (et en combien de ticks).
- Quand le puzzle repose sur un timing précis, le test vérifie aussi un **contre-exemple** proche (ex : Niveau 3 avec deux branches de même longueur → `FUSE_FAIL`), pour garantir que le puzzle n'est pas trivial.
- Toute modification d'une règle de simulation doit garder ces tests verts : ils protègent la jouabilité de la progression.

---

## Niveau 2 : « Contrepoint » (Introduction du Diviseur)

### La nouvelle machine — Le Diviseur (Splitter)

- **Logique :** 1 entrée (par l'arrière), 2 sorties (Gauche et Droite par rapport à son orientation). Il envoie la 1ʳᵉ particule à gauche, la 2ᵉ à droite, et ainsi de suite en **alternance stricte**.
- **Son :** Silencieux (voir décision n° 22).
- Règles détaillées : voir [§Diviseur](#le-diviseur).

### Configuration du niveau

- **Grille :** 12 × 8.
- **Gamme :** La Mineur Pentatonique (A3) — La, Do, Ré, Mi, Sol.
- **Tempo :** 115 BPM.
- **Carte :**
  - 1 **Source rapide** en (1, 3), vers la droite : émet un La (`degree: 0`) tous les 2 ticks (= croches).
  - 2 **Collecteurs** : en (10, 1), 6 notes de Do (`expectedNote: 1`) ; en (10, 6), 6 notes de Mi (`expectedNote: 3`).
- **Solution de référence :** victoire au tick 36. La voix basse, plus longue, entre une note après la voix haute ; ensuite Do et Mi alternent.

### La résolution & le plaisir

- Le joueur place un Diviseur devant la Source pour séparer le flux rapide en deux flux lents (tous les 4 ticks chacun), puis met 1 Transpositeur sur la branche du haut et 3 Transpositeurs sur celle du bas.
- **Résultat musical :** au lieu d'une seule ligne monotone, l'usine joue un dialogue à deux voix (Do - Mi - Do - Mi) en contrepoint !

---

## Niveau 3 : « L'Accord Parfait » (Introduction du Fusionneur)

### La nouvelle machine — Le Fusionneur (Combiner)

- **Logique :** 2 entrées latérales (Gauche et Droite), 1 sortie centrale (vers l'avant). Lorsqu'une particule arrive sur une entrée, elle est mise en attente (**tolérance : 1 tick**). Si une seconde particule arrive sur l'autre entrée dans cette fenêtre, elles fusionnent en une particule d'Accord (`chordDegrees`). Si elle attend trop longtemps, elle est détruite (événement `FUSE_FAIL`, silencieux).
- **Son :** Silencieux ; l'Accord s'entend à son arrivée au Collecteur (voir décision n° 22).
- Règles détaillées : voir [§Fusionneur](#le-fusionneur).

### Configuration du niveau

- **Grille :** 12 × 8.
- **Gamme :** Do Majeur Pentatonique (C4).
- **Tempo :** 105 BPM.
- **Carte :**
  - 1 **Source** en (1, 3), vers la droite : émet un Do (`degree: 0`) tous les 4 ticks.
  - 1 **Collecteur** en (10, 3), aligné avec la Source : exige 6 Accords de tierce [Do, Mi] (`expectedChord: [0, 2]`). Le joueur construit un losange Diviseur → deux branches → Fusionneur.

### La résolution & le plaisir

C'est le premier vrai **puzzle de synchronisation rythmique**. Le joueur divise le flux en deux branches, met 2 Transpositeurs sur l'une (pour obtenir Mi), et doit faire arriver les deux notes dans le Fusionneur sur le même tick.

Le piège : le Diviseur alterne, donc **la particule de droite part 4 ticks après celle de gauche**, alors que les 2 Transpositeurs ne retardent leur branche que de 2 ticks.

- **Solution exacte :** la **branche qui porte les Transpositeurs doit être 2 cases plus longue** que l'autre. Cela fonctionne quel que soit le côté :
  - Transpositeurs à gauche : la gauche dure `+2` (cases) `+2` (traitement) = 4 ticks de plus, ce qui compense exactement le départ tardif de la droite.
  - Transpositeurs à droite : la droite arrive 8 ticks après sa partenaire, c'est-à-dire en même temps que la particule gauche **suivante**. (La toute première particule gauche reste alors seule : un `FUSE_FAIL` au démarrage, sans conséquence sur la jauge.)
- **Contre-exemple :** deux branches de même longueur donnent un écart de 2 ticks, supérieur à la tolérance → `FUSE_FAIL` à chaque paire. Le joueur entend que « ça ne tombe pas juste » et doit rallonger.
- La tolérance de 1 tick pardonne une erreur d'une case, sans rendre le puzzle trivial.
- **Solution de référence :** Transpositeurs sur la branche haute, passée par la ligne 0 (12 cases contre 10) : victoire au tick 56, sans aucun `FUSE_FAIL`.
- **Aide au réglage :** à chaque paire ratée, un « +N » s'affiche à côté de l'entrée du Fusionneur dont la branche arrive N ticks trop tôt (événement `FUSE_OFFSET`) : il suffit de la rallonger de N cases. La consigne du niveau l'explique dans le HUD.

---

## Niveau 4 : « L'Écho Infini » (Introduction du Boucleur)

### La nouvelle machine — Le Boucleur (Looper)

- **Logique :** Entrée par l'arrière, sortie principale vers l'avant, sortie secondaire à droite (événement `ECHO` quand la copie part). Possède un **nombre de passages** configurable par niveau (`loopCycles`, **3** au Niveau 4). À chaque passage, la particule sort tout droit et une **copie** (`echo + 1`) part vers la sortie secondaire (qui peut être rebouclée en amont), tant que `echo + 1 < loopCycles`. Au dernier passage, la particule sort définitivement, sans copie.
- **Son :** Silencieux ; chaque copie s'entend à son arrivée au Collecteur, comme les autres notes (voir décision n° 22). Visuellement, l'écho pâlit avec `echo`.
- Règles détaillées : voir [§Boucleur](#le-boucleur).

### Configuration du niveau

- **Grille :** 14 × 8.
- **Gamme :** Ré Dorien pentatonique (D4) — Ré, Mi, Fa, La, Si (intervalles `[0, 2, 3, 7, 9]`, sous-ensemble du mode Dorien).
- **Tempo :** 120 BPM.
- **Carte :**
  - 1 **Source très lente** en (1, 3), vers la droite : émet un Ré (`degree: 0`) seulement tous les 8 ticks (= toutes les 2 temps, une demi-mesure).
  - 1 **Collecteur** en (12, 3), aligné avec la Source : demande **12 notes parmi Mi, Fa, La d'affilée, dont 8 échos**, dans n'importe quel ordre (`acceptedNotes: [1, 2, 3]`, `minEchoes: 8`). Un écho est une copie créée par un Boucleur ; on les compte sur les 12 dernières notes valides. Un Ré non transposé est rejeté et remet la jauge à 0.
- **Boucleur :** `loopCycles: 3`.
- **Condition de victoire :** la jauge de notes est pleine, la jauge d'échos aussi, **et** la simulation vient de tourner **16 ticks consécutifs (1 mesure) sans accroc** (`stableTicks: 16` : aucun `BLOCKED`, Sources comprises, ni `COLLECT_FAIL`, ni `FUSE_FAIL`). C'est la règle « zéro goulot » du Niveau 5, en plus court. Le HUD affiche un compteur par condition : notes, échos, « 1 mesure sans accroc ».

### La résolution & le plaisir

- La Source étant trop lente, le joueur crée une **boucle fermée** : Source → tapis de jonction → Transpositeur → Boucleur → Collecteur, et la sortie secondaire du Boucleur revient sur le côté du tapis de jonction.
- Chaque Ré monte d'un degré à chaque tour (Ré → **Mi** → **Fa** → **La**) : une seule impulsion produit 3 notes, dont 2 échos. En régime établi, 12 notes consécutives contiennent donc exactement 8 échos.
- **Résultat musical :** les arpèges de deux impulsions successives se chevauchent, ce qui crée un véritable **canon** hypnotique (Mi Mi Fa Mi Fa La Mi Fa La…), avec des échos de plus en plus doux.
- **Le Boucleur est indispensable.** Sans `minEchoes`, une ligne de tapis avec un seul Transpositeur gagnait au tick 99 (12 Mi), sans découvrir la machine. Avec `minEchoes: 8` :
  - ligne sans Boucleur : 12 notes sur 12, mais **0 écho** ; aucune combinaison de tapis, Transpositeurs, Diviseurs et Fusionneurs ne crée d'écho ;
  - un Boucleur dont la copie n'est pas réinjectée : 1 écho par note, soit **6 sur 12**, insuffisant ;
  - une boucle fermée : **8 sur 12**. Deux Boucleurs en cascade (boucle « déroulée ») y arrivent aussi : variante acceptée, la machine est comprise.
- **Contrainte de timing (confirmée par la solution de référence) :** en notant `P` la durée d'un tour de boucle en ticks, il faut `P mod 8 ∈ {2, 3, 5, 6}`. Sinon, une copie arrive à la jonction en même temps qu'une nouvelle particule, ou le Transpositeur sature : la boucle **frotte** (`BLOCKED`) au moins toutes les 9 ticks, sans jamais se stabiliser.
- **Parité :** une boucle fermée sur la grille compte toujours un nombre **pair** de cases, et `P` = nombre de cases + 1 (le tick de traitement du Transpositeur). `P` est donc impair : en pratique, `P mod 8 ∈ {3, 5}`, soit `P = 11, 13, 19, 21…`. Les boucles compactes de 6 et 8 cases (`P = 7, 9`) échouent ; la plus petite boucle valide est un rectangle 5 × 2 (10 cases).
- **Sans la fenêtre de stabilité, n'importe quelle boucle gagnerait.** Un embouteillage ne produit jamais de mauvaise note, et la boucle de 8 cases remplirait même la jauge de notes plus vite (tick 47). La fenêtre de 16 ticks fait de la longueur de la boucle le cœur du puzzle : le joueur entend les clics étouffés et voit les particules trembler.
- **Solution de référence :** Jonction (2, 3) → Transpositeur (3, 3) → tapis → Boucleur (6, 3) → tapis → Collecteur, retour par la ligne 4 (boucle de 10 cases, `P = 11`) : 12ᵉ note au tick 49, 8ᵉ écho et victoire au tick 54, sans aucun `BLOCKED`. La boucle de 12 cases (`P = 13`) gagne aussi ; celles de 6, 8 et 14 cases (`P = 7, 9, 15`) remplissent la jauge mais ne gagnent jamais.

---

## Niveau 5 : « La Symphonie Mécanique » (Niveau Examen)

### Objectif

Combiner toutes les mécaniques apprises pour orchestrer un morceau complet à **3 pistes**.

### Configuration du niveau

- **Grille :** 16 × 10.
- **Gamme :** Fa Majeur Pentatonique (F3) — Fa, Sol, La, Do, Ré.
- **Tempo :** 118 BPM.
- **Carte :**
  - **Source A** (Grave, timbre `pluck`) en (0, 9), vers la droite : émet une basse lente, Fa3 (`degree: 0`, `octaveOffset: 0`), tous les 8 ticks.
  - **Source B** (Médium, timbre `sine`) en (0, 4), vers la droite : émet un Fa4 (`degree: 0`, `octaveOffset: 1`) tous les 2 ticks.
  - **3 Collecteurs distincts** à alimenter simultanément (les notes sont données en [index absolu](#index-absolu-dune-note)) :
    1. **Basse**, en (15, 9) : 8 Fa3 (`expectedNote: 0`) **sur les temps forts** (`beatPeriod: 8` : une note n'est valide que si elle est collectée à un tick multiple de 8, sinon `COLLECT_FAIL`). Le trajet depuis la Source doit donc durer un multiple de 8 ticks. La ligne droite fait 14 cases : il faut un détour de 2 cases.
    2. **Mélodie**, en (15, 6) : 12 notes de l'arpège Sol4, La4, Do5 (`acceptedNotes: [6, 7, 8]`), dans n'importe quel ordre. La boucle d'arpège est la solution musicale suggérée, **pas une obligation** : des Sol4 produits par un seul Transpositeur sont aussi valides. (Un Boucleur laisse sortir chaque note intermédiaire : un collecteur « Do5 seulement » serait impossible à satisfaire avec une boucle.)
    3. **Accords**, en (15, 3) : 8 Accords [La4, Do5] (`expectedChord: [7, 8]`) synchronisés via un Fusionneur.
  - Les Sources sont à gauche, les trois Collecteurs alignés à droite : le joueur organise toute l'usine.

### Condition de victoire

- Les 3 jauges sont à **100 %** et la simulation vient de tourner **32 ticks consécutifs (2 mesures) sans aucun `BLOCKED`** (Sources comprises : le niveau exige « zéro goulot »), **ni `COLLECT_FAIL`, ni `FUSE_FAIL`** : `stableTicks: 32`, le mécanisme introduit au Niveau 4.
- Une jauge pleine reste plafonnée à 100 % tant qu'elle ne reçoit pas de note invalide (qui la remet à 0, comme au Niveau 1).
- Une fois validé, l'usine passe en mode **« Écoute Libre »** : la simulation continue indéfiniment, sans condition d'échec, pour que le joueur puisse admirer et écouter sa création.

### Pistes de résolution

- **Accords :** un premier Diviseur sépare le flux de la Source B (une particule toutes les 2 ticks) en deux moitiés, toutes les 4 ticks chacune. L'une alimente un second Diviseur, qui nourrit les branches La4 (2 Transpositeurs) et Do5 (3 Transpositeurs) du Fusionneur. Comme au Niveau 3, la branche droite part 4 ticks après la gauche.
  - Les deux branches relient les mêmes cases, donc leurs longueurs ont la même parité. Comme elles diffèrent d'**un** Transpositeur, une synchronisation exacte est impossible : l'écart minimal est de 1 tick, absorbé par la tolérance du Fusionneur.
  - Vérifié par simulation : par exemple, branche gauche avec 2 Transpositeurs et 14 cases, branche droite avec 3 Transpositeurs et 10 cases → aucun `FUSE_FAIL`, aucun `BLOCKED`.
- **Mélodie :** l'autre moitié du flux (une particule toutes les 4 ticks) est **trop dense pour une boucle d'arpège**. Le Transpositeur du chemin de retour devrait traiter 2 copies toutes les 4 ticks, espacées d'exactement 2 ticks, ce qui exige `P ≡ 2 (mod 4)`. Or `P` est toujours impair (voir Niveau 4) : la boucle frotte quelle que soit sa longueur (vérifié par simulation).
  - Il faut donc un **troisième Diviseur** : une moitié (toutes les 8 ticks) entre dans la boucle, qui suit alors les règles du Niveau 4 (`P mod 8 ∈ {3, 5}`, plus petite boucle : 10 cases). L'autre moitié doit aussi finir dans le collecteur de Mélodie : en Sol4 direct (1 Transpositeur), ou dans une seconde boucle (double canon).
  - La boucle ne contient qu'**un** Transpositeur, sur le chemin de retour, et un autre est placé **en amont de la jonction**, hors de la boucle (Fa4 → Sol4). Si ce premier Transpositeur était dans la boucle, chaque tour monterait de 2 degrés (Sol4, Do5, Ré5) et Ré5 serait rejeté.
- **Basse :** le trajet de la Source A au collecteur doit durer un multiple de 8 ticks (8 ou 16 cases, un Transpositeur compte pour 2).

- **Solution de référence (jouabilité prouvée) :** victoire au tick 79, sans aucun `BLOCKED` (Sources comprises), `FUSE_FAIL` ni `COLLECT_FAIL`. Elle utilise les 7 machines :
  - Diviseur 1 (1, 4) ; vers le haut, tapis (1, 3) → Diviseur 2 (2, 3) ;
  - losange des Accords : branche haute par la ligne 1 avec 3 Transpositeurs (Do5), branche basse par la ligne 4 avec 2 Transpositeurs (La4), 2 cases plus courte → Fusionneur (14, 3) ;
  - vers le bas, Diviseur 3 (1, 5) orienté vers le bas : d'un côté une ligne directe par la ligne 5 (1 Transpositeur → Sol4) qui entre dans le collecteur de Mélodie par le haut ; de l'autre, la descente (0, 5–6), un Transpositeur (1, 7) hors boucle, puis une boucle de 10 cases Jonction (2, 7) → Boucleur (6, 7), retour par la ligne 8 avec un Transpositeur ; la sortie du Boucleur suit la ligne 7 et entre par le bas ;
  - Basse : ligne 9 avec un détour par (13, 8)–(14, 8), soit 16 cases.
- **Contre-exemples testés :** Basse en ligne droite (`COLLECT_FAIL` à chaque note, hors temps fort) ; branches du losange de même longueur (`FUSE_FAIL`) ; boucle alimentée toutes les 4 ticks sans 3ᵉ Diviseur (elle frotte sans fin).

---

## Spécifications de simulation des nouvelles machines (`src/core/`)

Les règles de [`02-mvp-specs.md` §3](./02-mvp-specs.md#3-spécifications-de-simulation-srccore-pour-éviter-les-bugs) restent valables (résolution de l'aval vers l'amont, un seul item par case). Les nouvelles machines occupent 1×1 case et ont une orientation.

### Index absolu d'une note

Pour comparer des notes de différentes octaves, on utilise l'**index absolu** :

```ts
noteIndex = degree + octaveOffset * scale.intervals.length
```

Exemple en Fa Majeur Pentatonique (F3) : Fa3 = 0, Sol4 = 6, La4 = 7, Do5 = 8. Pour les notes de l'octave de base (`octaveOffset: 0`), l'index absolu est égal au degré : les Niveaux 1 à 4 ne changent pas.

### Extensions des types et configurations

- **`MusicNoteToken`** (voir [`01-music-system.md` §5](./01-music-system.md)) :
  - `echo?: number` — nombre de passages déjà effectués dans un Boucleur (0 par défaut). Sert au compteur du Boucleur et à l'opacité de la particule.
  - `chordDegrees?: number[]` — **index absolus, triés par ordre croissant**. Pour un Accord, `degree` et `octaveOffset` sont ceux de la note la plus grave.
- **Configuration d'une Source** : `degree`, `octaveOffset` et `timbre` sont définis par le niveau (le timbre existe déjà dans `SourceSpec` ; `octaveOffset` est à ajouter).
- **Configuration d'un Collecteur** : exactement une des trois attentes, plus des options :
  - `expectedNote: number` — une seule note (index absolu) ;
  - `acceptedNotes: number[]` — n'importe quelle note de l'ensemble ;
  - `expectedChord: number[]` — un Accord exact (index absolus triés) ;
  - `beatPeriod?: number` — la note n'est valide que si elle est collectée à un tick multiple de `beatPeriod` ;
  - `minEchoes?: number` — nombre minimal d'échos (`echo ≥ 1`) parmi les `target` dernières notes valides. Une note invalide remet aussi ce compte à 0. `COLLECT_SUCCESS` porte alors le compte courant dans `echoes` ;
  - `target: number`.
  - Une note simple dans un Collecteur d'Accords, ou un Accord dans un Collecteur de notes, est invalide (`COLLECT_FAIL`).
- **Configuration d'un niveau** :
  - `loopCycles` pour les Boucleurs (3 par défaut) ;
  - `stableTicks?: number` — fenêtre de stabilité : la victoire exige, en plus des jauges pleines, `stableTicks` ticks consécutifs (le tick courant compris) sans `BLOCKED`, `COLLECT_FAIL` ni `FUSE_FAIL`. Absent : aucune exigence (Niveaux 1 à 3).

### Victoire

- Le niveau est gagné au premier tick où **toutes les jauges sont pleines** (échos exigés compris) et la fenêtre de stabilité éventuelle est tenue. La victoire est alors **verrouillée** (elle ne se perd plus) et `core` émet `LEVEL_COMPLETE`, une seule fois. Le HUD n'affiche la bannière que sur cet événement.

### Nouveaux événements

```ts
  | { type: 'SPLIT'; x: number; y: number; side: 'LEFT' | 'RIGHT'; token: MusicNoteToken }
  | { type: 'FUSE'; x: number; y: number; token: MusicNoteToken; inputs: [MusicNoteToken, MusicNoteToken] } // token = l'Accord créé
  | { type: 'FUSE_FAIL'; x: number; y: number; token: MusicNoteToken }  // particule détruite après attente
  | { type: 'FUSE_OFFSET'; x: number; y: number; side: 'LEFT' | 'RIGHT'; ticks: number } // branche à rallonger
  | { type: 'ECHO'; x: number; y: number; token: MusicNoteToken }       // token = la copie (echo ≥ 1)
  | { type: 'LEVEL_COMPLETE' }                                           // au tick de la victoire, une seule fois
```

### Entrées acceptées

| Machine | Accepte une particule venant de… |
| --- | --- |
| Diviseur | l'arrière uniquement |
| Fusionneur | ses côtés gauche et droit uniquement |
| Boucleur | l'arrière uniquement |
| Transpositeur | l'arrière uniquement, et **jamais un Accord** (la particule reste bloquée devant, `BLOCKED`) |

Le Diviseur et le Boucleur traitent un Accord comme une particule ordinaire.

### Le Diviseur

- Se comporte comme un tapis : la particule entrée au tick `t` sort au tick `t + 1`.
- La première particule part à gauche. L'alternance est **stricte** : si la sortie visée est occupée, le Diviseur **attend** et émet `BLOCKED`, sans basculer sur l'autre sortie (sinon les voix du Niveau 2 et les paires du Niveau 3 se décalent).
- `SPLIT` est émis au moment où la particule sort.

### Le Fusionneur

- Chaque entrée retient au plus 1 particule. Une particule arrivée au tick `a` peut fusionner avec une particule arrivant sur l'autre entrée **au plus tard au tick `a + tolérance`** (tolérance = 1 tick).
- **Fusion :** au tick de la seconde arrivée, les deux particules deviennent un Accord (nouvel `id`, `chordDegrees` triés, `echo: 0`, timbre de la note la plus grave) → `FUSE`. L'Accord sort par l'avant au tick suivant (ou `BLOCKED` si la case est occupée).
- **Expiration :** au tick `a + tolérance + 1`, si la particule est toujours seule, elle est détruite → `FUSE_FAIL`. L'expiration est résolue **avant** les déplacements du tick.
- Tant qu'un Accord n'est pas sorti, le Fusionneur n'accepte aucune nouvelle particule. Une particule qui arrive sur une entrée déjà occupée reste bloquée derrière.
- Les notes de l'Accord sont l'union triée des index absolus des deux particules : un Accord peut donc entrer dans un Fusionneur pour former un accord de 3 notes.
- **`FUSE_OFFSET` (aide au réglage) :** quand une particule arrive seule alors que sa partenaire d'en face vient d'expirer, l'écart d'arrivée est ramené à la période des arrivées sur cette entrée (pour viser la partenaire la plus proche, passée ou suivante). L'événement indique l'entrée dont la branche est en avance et de combien de ticks. Il n'est émis ni sans période connue (premières particules), ni si l'écart reste dans la tolérance.
- **Visuel :** un Accord est dessiné en bandes verticales, une couleur par note (du grave à l'aigu). Un Collecteur d'Accords a une bordure intérieure par note supplémentaire.

### Le Boucleur

- Une particule entrée au tick `t` est traitée au tick `t + 1` :
  - l'originale sort par l'avant ;
  - si `echo + 1 < loopCycles`, une copie (nouvel `id`, `echo + 1`) sort par la droite → `ECHO`.
- **Sorties atomiques :** le Boucleur ne libère rien tant que **toutes** les sorties nécessaires ne sont pas libres. Il garde alors la particule et émet `BLOCKED`. C'est déterministe, et un embouteillage reste visible au lieu de faire disparaître un écho sans rien dire. Un Collecteur devant le Boucleur n'absorbe donc pas la particule à l'étape 1 : le Boucleur est résolu à l'étape 2, ses deux sorties ensemble.
- **Ordre des événements :** `MOVE` de l'originale, puis `ECHO` et `MOVE` de la copie (qui apparaît dans le Boucleur puis glisse sur sa droite).
- Le compteur est porté par la particule : le Transpositeur conserve `echo`, un Accord créé par le Fusionneur repart à `echo: 0`.

---

## Journal des décisions

Écarts relevés dans les consignes initiales et décisions prises (décembre 2026 ; n° 11 à 14 : implémentation du Niveau 4 ; n° 15 à 20 : Niveau 5 ; n° 21 : révision du Niveau 4 ; n° 22 : refonte du son ; n° 23 à 28 : monde persistant ; n° 29 à 33 : révision ; n° 34 et 35 : Niveau 2 ; n° 36 : Niveau 3 ; n° 37 à 39 : cadence et motifs ; n° 40 à 42 : Niveaux 4 à 6 ; n° 43 à 46 : une seule usine pour les quatre niveaux).

| # | Point relevé | Décision |
| --- | --- | --- |
| 1 | Niveau 3 : le Diviseur alterne, donc les branches sont décalées de 4 ticks ; « rallonger l'autre branche de 2 cases » ne synchronise pas. | Le décalage devient le cœur du puzzle : la branche **des Transpositeurs** est 2 cases plus longue. Tolérance du Fusionneur réduite de 2 à **1 tick** pour que deux branches égales échouent. |
| 2 | Niveau 4 : « 8 ticks = 2 mesures » est faux (1 mesure = 16 ticks). | On garde 8 ticks (= 2 temps) : les arpèges se chevauchent et forment un canon. Alternative si besoin : 16 ticks pour un ostinato d'un arpège par mesure. |
| 3 | Niveau 4 : Ré Dorien a 7 degrés, et Ré → Mi → Fa → La saute Sol avec un Transpositeur `+1`. | Gamme **Ré Dorien pentatonique** (Ré, Mi, Fa, La, Si) : 5 degrés, aucune modification du type, et `+1` donne exactement Ré → Mi → Fa → La. |
| 4 | Niveau 4 : le Collecteur n'attend qu'un seul degré. | Nouveau champ `acceptedNotes` (ensemble, sans ordre imposé). |
| 5 | Niveau 4 : « 2 cycles » ne permet qu'une réinjection ; sortie secondaire bloquée non définie. | `loopCycles = 3`, compteur porté par le token (`echo`), sorties atomiques avec `BLOCKED`. |
| 6 | Niveau 5 : cibles, « temps forts », octave des Sources et collecteur « Do5 » non définis. | Cibles 8 / 12 / 8, `beatPeriod: 8`, `octaveOffset` dans la configuration des Sources, Mélodie = arpège [Sol4, La4, Do5], index absolu pour les accords, fenêtre de stabilité de 32 ticks. Jouabilité à prouver par la solution de référence. |
| 7 | Diviseur : comportement si la sortie visée est occupée. | Alternance stricte : il attend (`BLOCKED`). |
| 8 | Niveaux 2 et 3 : positions de la Source et des Collecteurs non définies. | Niveau 2 : Source (1, 3), Collecteurs Do (10, 1) et Mi (10, 6). Niveau 3 : Source (1, 3) et Collecteur (10, 3) alignés, pour que le joueur construise le losange lui-même. |
| 9 | Niveau 3 : le joueur n'a que le son pour comprendre un écart de timing. | Événement `FUSE_OFFSET` et étiquette « +N » sur l'entrée à rallonger. |
| 10 | Collecteurs : format `expectedDegree` du MVP. | Remplacé par `expectedNote` / `expectedChord` (index absolus), en place depuis le Niveau 3. |
| 11 | Niveau 4 : positions de la Source et du Collecteur non définies. | Source (1, 3) et Collecteur (12, 3) alignés, comme au Niveau 3. |
| 12 | Niveau 4 : `P mod 8 ∈ {2, 3, 5, 6}` était une estimation. | Confirmé par la simulation. Par parité, `P` est impair : seuls `{3, 5}` sont atteignables, et la plus petite boucle valide fait 10 cases. |
| 13 | Niveau 4 : une boucle mal réglée frotte (`BLOCKED`) mais gagne quand même, parfois plus vite. | Fenêtre de stabilité `stableTicks: 16` (1 mesure sans accroc), mécanisme générique repris au Niveau 5 avec 32 ticks. Victoire verrouillée et annoncée par `LEVEL_COMPLETE`. |
| 14 | Boucleur : son de l'événement `ECHO` non précisé. | La copie rejoue sa note à vélocité `1 − 0,15 × echo` ; ses transpositions suivantes gardent cette vélocité. Visuellement, l'écho pâlit de la même façon. |
| 15 | Niveau 5 : une boucle de Mélodie alimentée toutes les 4 ticks frotte toujours (il faudrait `P ≡ 2 mod 4`, or `P` est impair). | On garde la Source B à 2 ticks. Les pistes de résolution passent par un 3ᵉ Diviseur : une moitié vers la boucle (toutes les 8 ticks), l'autre en Sol4 direct ou vers une seconde boucle. |
| 16 | Niveau 5 : la Mélodie peut être faite sans Boucleur (Sol4 via un seul Transpositeur). | Le Boucleur reste **optionnel** : la boucle d'arpège est la solution musicale suggérée, pas une contrainte. |
| 17 | Niveau 5 : « un Transpositeur avant le Boucleur et un autre sur le retour » est ambigu. | Le premier est en amont de la jonction, hors de la boucle ; sinon chaque tour monte de 2 degrés et Ré5 est rejeté. |
| 18 | Niveau 5 : losange La4 / Do5 (1 Transpositeur d'écart). | Synchronisation exacte impossible par parité ; l'écart de 1 tick est absorbé par la tolérance du Fusionneur. Une Basse hors temps fort est un `COLLECT_FAIL`. |
| 19 | Niveau 5 : positions des Sources et des Collecteurs non définies. | Sources à gauche (B en (0, 4), A en (0, 9)), Collecteurs alignés à droite (Accords (15, 3), Mélodie (15, 6), Basse (15, 9)). La Basse en ligne droite tombe hors temps fort : le détour fait partie du puzzle. |
| 20 | Niveau 5 : notes de plusieurs octaves dans le HUD (Fa3 et Fa4 s'appelaient tous deux « Fa »). | Le HUD affiche l'octave (Sol4, Do5, Fa3) dès qu'un niveau mélange plusieurs octaves, et précise « sur les temps forts ». En Écoute Libre, la bannière l'annonce et l'usine continue de jouer. |
| 21 | Niveau 4 : une ligne de tapis avec un seul Transpositeur suffisait (12 Mi au tick 99), le Boucleur n'était pas découvert. | Le Collecteur exige **8 échos sur 12 notes** (`minEchoes`). Un critère de débit a été écarté : il se contourne en stockant des particules sur les tapis, puis en les libérant d'un coup. |
| 22 | Toutes les machines jouaient un son (Source, Transpositeur, clics du Diviseur et des blocages, Accord du Fusionneur, écho du Boucleur, cloche avec réverbération du Collecteur) : bruit permanent, et la Source répétant toujours la même note, la musique ne venait pas du joueur. | **Seul le Collecteur joue**, à chaque particule reçue (réussie ou rejetée) : sa note ou son Accord, voix triangle unique, sans réverbération, compresseur ni résonance, vélocité fixe. La décision n° 14 (vélocité des échos) est abandonnée. Le `timbre` des particules n'a plus d'effet audio. |
| 23 | Refonte inspirée de Shapez : grille fixe, gisements de formes à extraire, bloc central, monde persistant. | Carte de 100 × 100 cases (`WORLD_MAP`), zoom et déplacement de la caméra. Les Niveaux 2 à 5 sont retirés du jeu et de la suite de tests en attendant d'être repensés comme des demandes du bloc. |
| 24 | Forme = instrument. | Cercle = guitare (mélodie), carré = basse (une octave plus bas), triangle = charleston (sans hauteur). Le type `Timbre` (`sine`, `pluck`, `perc`) devient `Shape` (`circle`, `square`, `triangle`). |
| 25 | « 8 Collecteurs par côté, 4 au début » : 4 au total ou par côté ? | **4 par côté** (les 4 emplacements centraux), soit 16 au début ; `openSlotsPerSide` permettra d'en ouvrir plus. Le Collecteur est posé par le joueur, sans orientation. |
| 26 | Source posée par le joueur : quelle note, quel rythme ? | Toujours Do (`degree: 0`, la note de base), une particule toutes les 4 ticks (une noire). La forme vient du gisement sous la Source. |
| 27 | Que fait le bloc d'une particule qui ne répond pas à la demande ? | Comme dans Shapez, elle est livrée et jouée, sans compter et **sans pénalité** : la progression est cumulée, plus « d'affilée ». `COLLECT_SUCCESS` / `COLLECT_FAIL` deviennent `COLLECT` (livraison, sonore) + `GOAL_PROGRESS` (progression). |
| 28 | Monde persistant : que deviennent Stop et la sélection de niveau ? | Stop vide les particules et garde machines et progression. La liste déroulante de niveaux disparaît : on enchaîne les niveaux dans l'ordre, et après le dernier, l'usine passe en écoute libre. La partie est sauvegardée depuis la décision n° 33. |
| 29 | Pause et Stop gênent le jeu d'automatisation (n° 28). | **Aucune pause** : l'usine se lance une fois (premier geste, exigé par l'audio du navigateur) et tourne en continu. Stop disparaît aussi. |
| 30 | Tempo par défaut. | **120 BPM** (au lieu de 110). |
| 31 | Collecteurs posés par le joueur (n° 25). | **Les Collecteurs sont déjà attachés** à chaque emplacement ouvert du bloc (16 au départ) et ne peuvent être ni posés, ni tournés, ni supprimés. Ouvrir des emplacements en attachera de nouveaux. Les emplacements verrouillés restent vides et interdits à toute machine. |
| 32 | Bouton « Lancer l'usine » (n° 29). | Retiré : l'usine tourne en permanence. L'horloge démarre au tout premier clic ou à la première touche, seule contrainte imposée par l'audio du navigateur. |
| 33 | Monde persistant mais perdu au rechargement de la page (n° 28). | Sauvegarde automatique dans le `localStorage` : machines, niveau, progression, emplacements ouverts ; pas les particules en circulation. Bouton « Nouvelle partie » à double clic de confirmation (pas de boîte de dialogue du navigateur). |
| 34 | Nouveau Niveau 2 : collecter des triangles. | « Premier Rythme » : **30 triangles de n'importe quelle note** (le charleston n'a pas de hauteur ; nouvelle attente « aucune note imposée »). Outils inchangés (Source, Tapis). Il remplace l'ancien Niveau 2 « Contrepoint », qui rejoint les niveaux en pause. Cible choisie à 30 (20 au Niveau 1). |
| 35 | Une sauvegarde en écoute libre (`levelId: null`) aurait sauté un niveau ajouté plus tard. | Sauvegarde v2 : liste des niveaux terminés ; on reprend au premier niveau non terminé. Une sauvegarde v1 est migrée (sa fin de partie voulait dire « Niveau 1 terminé »). |
| 36 | Nouveau Niveau 3 : collecter des carrés. | « Ligne de Basse » : **20 carrés Do**. La basse a une hauteur, donc on impose la note de base d'une Source (comme au Niveau 1), contrairement au charleston du Niveau 2. Outils inchangés. Il remplace l'ancien Niveau 3 « L'Accord Parfait », qui rejoint les niveaux en pause. |
| 37 | Niveau 4 : triangle + cercle et triangle + carré au même temps, en alternance. Toutes les Sources émettent à chaque temps, en phase, et aucune machine ne permet à une forme d'arriver un temps sur deux. | **Cadence de Source** réglable par le joueur (touche C) : noire (4 ticks) ou blanche (8 ticks). Choix du joueur entre trois options (cadence par forme fixe, nouvelle machine Évacuateur) : les Niveaux 1 à 3 ne changent pas. |
| 38 | Comment juger « en même temps » et « en alternance » ? | Nouvelle demande de **motif** : les livraisons d'un tick sont comparées au pas attendu (mêmes formes, autant de fois chacune), les pas se suivent à une noire d'écart. La cible compte les temps réussis **d'affilée** : un temps faux ou manqué remet la série à zéro. Les notes ne comptent pas. |
| 39 | Cible du Niveau 4. | 16 temps d'affilée (4 mesures). Il remplace l'ancien Niveau 4 « L'Écho Infini », qui rejoint les niveaux en pause. |
| 40 | Le Niveau 4 (triangle + cercle et triangle + carré en alternance) demandait trop d'un coup. | Progression en trois niveaux pour construire le rythme : 4 « Cercle et Charleston » (triangle + cercle à chaque temps : arriver ensemble), 5 « Contretemps » (triangle seul sur les temps 1 et 3, triangle + carré sur les temps 2 et 4 : cadence et choix du temps), 6 « Le Groove » (l'ancien Niveau 4). Cibles : 16 temps d'affilée. |
| 41 | « Temps 1 et 3 » n'a de sens que si le motif est calé sur la mesure. | Le pas attendu dépend du temps de la partie (`pattern[temps % longueur]`), plus de la position dans la série : une série peut commencer sur n'importe quel temps, mais chaque pas a ses temps. Le bloc éclaire le pas du temps en cours. |
| 42 | Le monde est conservé : les carrés du Niveau 3 cassaient le motif du Niveau 4. | Les formes absentes du motif sont ignorées (elles jouent toujours). Pas besoin de démonter les lignes des niveaux précédents. |
| 43 | Les niveaux successifs démontaient ou rendaient inutile l'usine précédente. | Quatre niveaux pour une seule usine qui reste utile : 1 « Premier Rythme » (10 triangles), 2 « Mélodie » (10 triangles et 10 cercles), 3 « Contretemps » (10 triangle + cercle, cercle sur les temps 2 et 4), 4 « Le Groove » (10 triangle + carré sur les temps 1 et 3, 10 triangle + cercle sur les temps 2 et 4). Ils remplacent les Niveaux 1 à 6 précédents. |
| 44 | Comment demander « 10 triangles et 10 cercles » ou « 10 triangle + cercle » ? | Une demande est une liste de **parts** (`quotas`) : une forme comptée une à une, ou une combinaison arrivant au même tick, jugée par temps dans un motif. Le niveau est terminé quand toutes les parts sont remplies. Les notes ne comptent plus (le champ reste possible par part). |
| 45 | Une combinaison comptée hors série permettrait de passer le Niveau 3 sans cadence (des cercles à chaque temps tombent aussi sur les temps 2 et 4). | Dans un motif, un temps faux ou manqué remet **toutes les parts** à zéro : il faut tenir le motif pendant toute la demande. |
| 46 | Ids des niveaux. | Nouveaux ids (`rythme`, `melodie`, `contretemps`, `groove`) : une sauvegarde de l'ancienne progression reprend au Niveau 1, avec son usine (les machines sont gardées). Les parts sont sauvegardées (`counts`, champ optionnel). |
| 47 | Le joueur n'arrive pas à avancer : la construction des niveaux est à reprendre. Point de départ : la musique du jeu. | Thème « Veilleuse » (synthwave 8 bits douce, 100 BPM, 16 mesures), écrit en partition de données dans `core`, dans la gamme du jeu. **Le but du jeu devient de construire une usine qui rejoue ce thème** ; les niveaux seront reconstruits à partir de lui. Les quatre niveaux actuels restent jouables en attendant. |
| 48 | Où écouter le thème ? | Menu d'accueil au lancement : « Écouter le thème » / « Jouer ». L'usine ne démarre plus au premier geste n'importe où, mais sur « Jouer » (remplace la décision n° 32). |
| 49 | Construire les niveaux qui mènent à « Veilleuse ». | Neuf niveaux, une voix (ou une précision) à la fois : charleston, croches, caisse claire, grosse caisse, basse, grille d'accords, puis la mélodie par hauteurs (Mi ; Sol et La ; Do et Ré). Le dernier niveau est exactement le thème A (mesures 5 à 8 : batterie, basse, mélodie), tiré de la partition du thème (`themeLoop`). |
| 50 | Régler le timing par la longueur des tapis bloquait le joueur. | **Temps musical** : une note est jouée une mesure après son extraction, quel que soit le trajet (`latency: 16`). Le rythme se règle sur la Source : cadence (C : noire, croche, blanche, ronde) et décalage par croches (V). Le Fusionneur et ses réglages de longueur ne sont plus nécessaires. |
| 51 | Comment juger « rejouer la musique » ? | Une **partition** par niveau, jugée à chaque tick (notes exactes, formes de la partition seulement), et **4 mesures justes d'affilée**. Remplace les parts et les motifs (`pattern`, supprimé) ; les parts restent pour les cartes de test. |
| 52 | Le thème a cinq voix jouables, dont deux percussions de plus. | Deux formes : losange (caisse claire) et hexagone (grosse caisse). Chaque forme joue l'instrument du thème (`SHAPE_VOICES`), avec un registre : la mélodie en octave 5, la basse en octave 2. |
| 53 | Produire des hauteurs précises sans Transpositeur en chaîne. | **Gisements de notes** : chaque gisement donne une note (Do, Ré, Mi, Sol, La pour la mélodie ; Do et Do aigu pour la basse). Carte 48 × 48 resserrée autour du bloc, par familles, 24 Collecteurs. |
| 54 | La basse suit les accords. | **Harmoniseur** : transpose selon l'accord de la mesure de jeu (décalages tirés des fondamentales du thème). Deux Sources de Do suffisent pour toute la grille. |
| 55 | Une mélodie n'a pas de cadence régulière. | **Porte** : séquenceur de 4 mesures, sur le temps musical. Aides : la dernière note vue, les cases attendues cerclées, « Recopier la partition ». |
| 56 | Entendre ce qu'il faut construire. | La partition est affichée en haut de l'écran ; le **guide**, à la demande, chante doucement les notes manquantes. |
| 57 | Les sauvegardes de l'ancienne carte. | Refusées (format v3) et mises de côté dans le `localStorage`, jamais écrasées ; la partie repart du Niveau 1. |
| 58 | Le bloc jouait la nappe et l'arpège du thème pendant la construction (n° 56). | Retiré : la musique du jeu ne joue pas pendant qu'on construit, c'est l'usine qui la joue. Le guide, qui joue aussi des notes du thème, est coupé par défaut. |
| 59 | Entendre le thème dès l'arrivée sur la page d'accueil. | Le thème démarre au chargement du menu ; quand le navigateur bloque l'audio sans geste, une invitation s'affiche et le premier clic ou la première touche (hors « Jouer ») le lance. |
| 60 | Couper le thème dans le menu d'accueil ? | Non : le bouton « Écouter / Arrêter le thème » est retiré. Le thème joue tant que le menu est affiché ; « Jouer » est le seul bouton. |
| 61 | Jouer au doigt sur mobile. | Un doigt pose et trace (rien n'est posé avant que le doigt se lève ou se déplace) ; deux doigts déplacent la vue et zooment (pincement) sans rien poser. Outil « Régler » (appareils tactiles seulement) : un doigt déplace la vue, un toucher choisit une machine et ouvre une barre Tourner / Cadence / Décalage / Programmer / Supprimer, les équivalents de R, C, V, E. `?tactile` dans l'adresse force ce mode sur ordinateur. |
| 62 | Interface sur un téléphone en paysage (≈ 900 × 300 à 400 px CSS). | Cadrage de départ adapté à l'écran (zoom entre 0,45 et 0,75), interface compacte sous 500 px de haut (titre et aide du niveau masqués, partition et boutons réduits). Vérifié sur l'émulateur Android (Chrome) : niveaux 1 et 2 réussis au doigt, éditeur de Porte utilisable. |
| 63 | Sur un vrai téléphone, un doigt zoomait au lieu de poser. | Un doigt annulé par le navigateur (`pointercancel`, que PixiJS ne transmet pas) restait « posé » : chaque nouveau doigt devenait le second d'un pincement. Les gestes lisent désormais le DOM (annulation comprise), oublient tout état au premier doigt d'un nouveau geste (`isPrimary`), et ne posent rien avant un toucher ou un déplacement. Tests : `tests/render/touch-gestures.test.ts`. |
| 64 | Les indications du niveau étaient peu visibles (petit texte dans le panneau d'objectif). | Une fenêtre d'indications s'ouvre au lancement (« Jouer ») et à chaque nouveau niveau : titre, voix à faire jouer, conseil, bouton « C'est parti ! » (ou Échap / Entrée / toucher à côté). Le bouton « ⓘ Indications » en haut à droite la rouvre. L'usine continue de tourner pendant la lecture. |
| 65 | Fin du jeu. | Quand le dernier niveau (« Veilleuse ») est réussi, des crédits défilent par-dessus l'usine, qui continue de jouer le thème : auteur ThomRick, thème « Veilleuse », PixiJS, Tone.js. « Continuer d'écouter l'usine » (ou Échap) les ferme ; en écoute libre, la fenêtre d'indications propose « Crédits » pour les revoir. |
| 66 | L'usine jouait sans tenir compte de l'ordre ni de la vitesse d'arrivée, et le jeu consistait surtout à régler des vitesses et des hauteurs. | **Refonte « Mesures »**. Supprimés : temps musical (`latency`, n° 50), partitions jugées (n° 51), cadence et décalage des Sources, Harmoniseur (n° 54), Porte (n° 55), guide (n° 56) et les neuf niveaux. Une Note est jouée quand elle arrive. |
| 67 | Un objet intermédiaire à fabriquer. | La **Mesure**, 8 cases d'une croche, extraite vierge d'un gisement ; l'**Imprimeur** la remplit de Notes. |
| 68 | Forme de l'Imprimeur : 9 entrées et une sortie. | 8 × 1 cases : la Mesure le traverse en longueur, chaque case est un emplacement, accessible par les deux longs côtés pour éviter les croisements de tapis. |
| 69 | Piles et files sans limite grandiraient indéfiniment. | 8 Notes par emplacement, 4 Mesures en attente par Récepteur ; au-delà, elles attendent sur le tapis. |
| 70 | Une lecture par Récepteur, ou une seule pour tout le bloc ? | Une par Récepteur : des voix peuvent se superposer. |
| 71 | Gisements trop rangés. | Carte 200 × 200, répartition au hasard selon une graine ; triangles et Mesures garantis près du bloc. |
| 72 | Losanges et hexagones. | Plus de gisement : une future machine changera l'instrument percussif des triangles. |
| 73 | Plusieurs Récepteurs superposaient leurs Mesures (n° 70). | **Un seul Récepteur**, le bloc central (7 × 7), avec 4 entrées, une par côté. File commune ; à égalité : gauche, haut, droite, bas. |
| 74 | Limite des piles de l'Imprimeur (n° 69). | **Une Note par emplacement** et une Mesure dans la machine ; le reste attend sur les tapis. |
| 75 | Obtenir le charleston en croches du thème. | Niveau 3 : les 8 cases remplies. Le Diviseur attendra un prochain niveau, pour factoriser l'usine. |
| 76 | Le bloc à 4 entrées (n° 73) manquait d'élégance. | Retour au bloc de 8 × 8 et à ses 6 entrées par côté, avec toujours une seule lecture. Priorité : le tour du bloc dans le sens des aiguilles d'une montre, depuis le bas du côté gauche. |
| 77 | Un second Imprimeur pouvait compléter une Mesure. | Une Mesure imprimée n'entre plus dans un Imprimeur : la compléter sera l'objet d'une nouvelle machine. Le niveau 3 se résout avec 8 lignes de Notes sur un seul Imprimeur. |
| 78 | Une Mesure ressortie vierge pouvait être imprimée plus loin. | État **Imprimée** porté par la Mesure dès son passage, avec ou sans Notes, et visible à ses barres colorées. |
| 79 | Mieux voir ce qui est joué. | Retour d'un **séquenceur** en haut de l'écran, en plus de la miniature du bloc. Il montre ce qui est joué, sans partition à suivre. |
| 80 | La ligne de Notes du niveau 1 pouvait rester branchée pendant les niveaux de Mesures. | Une **Note seule casse la série** : le compte de Mesures repart de zéro. Une Mesure mal imprimée ne compte pas, mais ne casse rien. |
| 81 | Une Mesure mal imprimée ne cassait pas la série (n° 80). | C'est aussi un motif raté : **toute livraison hors motif** remet le compte à zéro. |
| 82 | Jouer deux Mesures ensemble alors que le bloc n'en lit qu'une à la fois. | La **Portée**, faite par une nouvelle machine, l'**Assembleur** : deux entrées de Mesures sur des côtés opposés, une sortie. Il attend sans limite de temps. |
| 83 | Contenu du niveau 4. | Le charleston en croches et une basse sur les temps : deux voix différentes, pour entendre la superposition, et l'usine du niveau 3 resservie telle quelle. |
| 84 | Le niveau 4 introduisait la basse trop tôt (n° 83). | Rester aux **percussions** : le charleston et la caisse claire du thème (temps 2 et 4). |
| 85 | Losanges et hexagones retirés (n° 72). | De nouveau en gisements, avec leurs couleurs d'origine. Les quatre premières ressources (triangles, Mesures, caisse claire, grosse caisse) sont garanties près du bloc ; mélodie et basse commencent à 45 cases. À ajuster en jouant. |
| 86 | Empiler plus de deux voix. | L'Assembleur accepte **Mesures et Portées**, dans toutes les combinaisons ; il en sort toujours une Portée. Le niveau 5 ajoute la grosse caisse et complète la batterie du thème. |
| 87 | Répartition des gisements selon l'avancée de la partie. | Trois couronnes : percussions, basse, mélodie. Toutes les hauteurs de basse et de mélodie sont garanties sur chaque carte. |
| 88 | Les tapis ne se croisent pas, d'où de longs détours. | Voulu pendant les niveaux de découverte ; des **tunnels** viendront plus tard. |

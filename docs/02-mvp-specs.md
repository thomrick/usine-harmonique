# Spécifications du MVP — L'Usine Harmonique

## 1. Le Monde : une carte persistante (inspirée de Shapez)

- **But du jeu :** construire une usine qui rejoue **« Veilleuse »**, le thème du jeu (voir [`03-audio-engine.md`](./03-audio-engine.md) §6). Chaque niveau ajoute une voix du thème, jusqu'au morceau complet.
- **Grille fixe de 48 × 48 cases**, que le joueur explore en zoomant (molette ou pincement) et en se déplaçant (WASD, flèches, clic molette ou Maj + glisser).
- **Gisements de notes :** des carrés de 3 × 3 cases qui donnent une forme **et une note**, nommés sur la carte. Ils entourent le bloc, par famille : batterie à l'est (Charleston ▲, Caisse claire ◆, Grosse caisse ⬢), basse au sud (Do, Do aigu ■), mélodie à l'ouest (Do, Ré, Mi ●) et au nord (Sol, La ●). Tous sont à moins de 16 tapis d'un Collecteur. Configuration : `WORLD_MAP` dans `src/core/config/map.ts`.
- **Bloc central** (8 × 8 cases, au centre) : il reçoit ce que livrent les Collecteurs et **joue chaque note à son temps musical** (§2bis). Chaque côté offre 8 emplacements de Collecteur ; les **6 emplacements centraux de chaque côté** sont ouverts et équipés d'un Collecteur (24). Le joueur ne pose, ne déplace ni ne supprime de Collecteur.
- **Monde persistant :** quand la partition d'un niveau est jouée juste, le niveau suivant commence aussitôt, dans le même monde : les machines posées restent.
- **L'usine tourne en permanence :** ni lecture, ni pause. Le jeu s'ouvre sur un **menu d'accueil** où l'on peut écouter le thème ; l'horloge de l'usine démarre au clic sur « Jouer ».
- **Tempo :** 100 BPM, celui du thème (`WORLD_MAP.bpm`).
- **Accompagnement et guide :** le bloc joue lui-même la nappe et l'arpège du thème, calés sur la boucle des niveaux ; le **guide** (bouton du HUD, activé par défaut) chante doucement les notes de la partition que l'usine ne joue pas encore.
- **Sauvegarde automatique** dans le `localStorage` (clé `usine-harmonique:save`) : toutes les 2 secondes si la partie a changé, et quand la page est masquée ou fermée. Elle garde les machines posées, les réglages des Sources (cadence, décalage), les programmes des Portes, les niveaux terminés et le niveau en cours (par leur id), les emplacements ouverts. Une série de mesures justes repart de zéro au chargement. Format versionné (`SAVE_VERSION` = 3, `src/core/save.ts`) : les sauvegardes v1 et v2, faites sur l'ancienne carte, sont refusées ; l'interface les met de côté (clé `usine-harmonique:save:archive`) avant qu'une nouvelle partie ne les remplace. Le bouton « Nouvelle partie » efface la sauvegarde.
- **Forme = instrument** (`SHAPE_VOICES`, `src/core/config/voices.ts`) : cercle = mélodie (onde carrée, registre de Do5), carré = basse (onde triangle, registre de Do2), triangle = charleston, losange = caisse claire, hexagone = grosse caisse (percussions : leur hauteur n'est pas jouée).

## 2. Les Machines

Toutes les machines occupent 1 × 1 case. Le joueur pose et supprime Sources, Tapis, Harmoniseurs et Portes ; les Collecteurs sont fournis par le bloc central. Touches sur la machine survolée : **C** cadence, **V** décalage (Source), **E** programmer (Porte).

| Machine | Pose | Rôle (core) |
| --- | --- | --- |
| **La Source** | Uniquement sur un gisement ; orientable. | Extrait la forme et la note du gisement. Émet quand `(tick − décalage) % cadence === 0` (§2ter). Chaque particule reçoit son **temps musical** à l'extraction : `playAt = tick + latence` (une mesure). Sortie occupée : elle garde la particule (§3.2). Une étiquette sous la Source indique sa note et son rythme (« Mi · croches », « 2 4 », « 3+ »). |
| **Le Tapis Roulant** | Partout sauf sur le bloc central. | Une case par tick (1 double-croche). Accepte une particule de tous les côtés sauf par sa sortie : deux lignes peuvent se rejoindre. |
| **L'Harmoniseur** (Niveau 6) | Entrée par l'arrière, sortie à l'avant. | Transpose la note selon l'accord de la mesure où elle sera jouée (grille du thème : Do, La m, Mi m, Sol — décalages 0, −1, +2, −2 degrés) : un Do devient la fondamentale de l'accord. Événement `HARMONIZE`. |
| **La Porte** (Niveau 7) | Entrée par l'arrière, sortie à l'avant. | Séquenceur de 4 mesures × 16 doubles-croches : une particule passe si la case de son temps musical (`playAt % 64`) est ouverte, sinon elle est jetée (`DROP`). Elle retient la dernière note vue, pour l'éditeur : les cases où la partition attend cette note y sont cerclées, et « Recopier la partition » les ouvre. |
| **Le Collecteur** | Déjà attaché à chaque emplacement ouvert ; fixe. | Absorbe les particules (de tous les côtés) et les livre au bloc (`COLLECT`), qui les joue à leur temps musical (`PLAY`). |

Le Transpositeur, le Diviseur, le Fusionneur et le Boucleur restent implémentés et testés (§3.3, [`04-levels-progression.md`](./04-levels-progression.md)), mais aucun niveau ne les propose.

## 2bis. Temps musical et partition

- **Le bloc joue chaque note une mesure après son extraction** (`latency: 16`), quel que soit le trajet : la longueur des tapis ne compte pas, le rythme se règle sur les Sources (et les Portes). Une note livrée en avance attend dans la file du bloc (`hubQueue`, `src/core/resolve/play.ts`) ; une note en retard (trajet de plus de 16 cases, bouchon) est jouée à son arrivée, marquée `late`, et sonne faux. Sans latence (cartes de test), une note est jouée dès sa livraison.
- **Partition d'un niveau** (`score`, `src/core/config/score.ts`) : une boucle de 1 ou 4 mesures calée sur le tick 0, une voix par forme, écrite comme le thème (une hauteur par départ de note ; les durées ne sont pas jugées). Seules les formes de la partition sont jugées.
- **Jugement** (`src/core/resolve/score.ts`), à chaque tick : les notes jouées doivent être exactement les notes attendues (forme et hauteur ; la hauteur d'une percussion n'est pas jugée). Une différence émet `SCORE_MISS` (notes manquantes et en trop) et rend la mesure fausse. En fin de mesure, `GOAL_PROGRESS` donne la série de mesures justes d'affilée (0 si la mesure était fausse) ; à **4 mesures justes d'affilée**, le niveau est terminé.
- **Affichage :** la partition du niveau en haut de l'écran (une ligne par voix, couleur des notes, tête de lecture, liseré rouge sous les cases mal jouées) ; le bloc montre le nom du niveau et 4 cases qui s'allument avec la série, et rougit à chaque erreur.
- Les demandes par livraisons (`quotas`, `src/core/resolve/demand.ts`) ne servent plus qu'aux cartes de test.

## 2ter. Cadence et décalage d'une Source

**C** fait passer la cadence par noire (4 ticks, par défaut), croche (2), blanche (8), ronde (16). **V** décale les émissions d'une croche (2 ticks) de plus dans la cadence, en revenant à 0 ; un décalage plus grand que la nouvelle cadence revient à 0. La latence valant une mesure, une Source réglée sur « 2 4 » est entendue sur les temps 2 et 4. Actions core : `Simulation.cycleCadence`, `cycleOffset`, `setGateStep`.

## 2quater. Les niveaux

Chaque niveau ajoute une voix (ou une précision) au thème, et part de l'usine du précédent. Les solutions de référence sont dans `tests/core/levels/solutions.ts` (`buildLevel1` … `buildLevel9`) et vérifiées par `tests/core/levels/levels.test.ts` : sans rien ajouter, le niveau ne se termine pas ; avec sa solution, il se termine en au plus 6 mesures.

| Niveau | Partition | Ce qu'il apprend | Solution de référence |
| --- | --- | --- | --- |
| 1 « Le Charleston » | ▲ sur les 4 temps | Extraire et relier ; la longueur ne compte pas. | Source (35, 21) vers la gauche, 6 tapis jusqu'au Collecteur (28, 21). |
| 2 « Croches » | ▲ en croches | Cadence (C). | C sur la Source : croches. |
| 3 « Caisse Claire » | + ◆ sur 2 et 4 | Décalage (V). | Source (35, 25), blanche décalée d'un temps. |
| 4 « Grosse Caisse » | + ⬢ sur 1, 3 et 3+ | Deux Sources pour une voix ; lignes qui se rejoignent. | Blanche en (35, 29) et ronde décalée de 5 croches en (35, 28), sur un même tapis vers (28, 26). |
| 5 « La Basse » | + ■ Do / Do aigu en croches | Notes des gisements. | Deux Sources à la noire, l'aiguë décalée d'une croche, vers (22, 28) et (25, 28). |
| 6 « La Grille » (4 mesures) | Basse du thème (Do, La, Mi, Sol) | Harmoniseur. | Un Harmoniseur sur chaque ligne de basse. |
| 7 « La Porte » | + les Mi de la mélodie | Porte. | Source de Mi à la croche, Porte recopiée de la partition, vers (19, 26). |
| 8 « Notes Hautes » | + les Sol et le La | Plusieurs lignes de mélodie. | Sol et La, chacun par sa Porte, vers (22, 19) et (25, 19). |
| 9 « Veilleuse » | Thème A complet (mesures 5-8) | Le morceau. | Do et Ré, chacun par sa Porte, vers (19, 21) et (19, 25). |

Après « Veilleuse », l'usine passe en **écoute libre** : elle joue le thème avec l'accompagnement du bloc, sans jugement.

## 3. Spécifications de Simulation (`src/core/`) pour éviter les bugs

Voici les règles techniques à imposer pour que la grille se comporte de façon 100 % déterministe :

1. **Ordre de résolution d'un tick (De l'aval vers l'amont) :**
   - **Étape 1 :** Les Collecteurs absorbent les particules qui leur font face et les livrent au bloc central.
   - **Étape 2 :** Les Transpositeurs et Tapis tentent de pousser leur particule vers la case cible (en commençant par les cases les plus proches des collecteurs, ou via un système de réservation de case sur le tick en cours) pour éviter qu'un tapis ne bloque artificiellement celui de derrière.
   - **Étape 3 :** Les Sources génèrent une nouvelle particule si `tick % interval === 0` et que la case devant est libre.
2. **Un seul item par case :** Une case `(x, y)` ne peut jamais contenir deux particules simultanément.
3. **Événements émis par `step(tick)`** (voir [§3.1](#31-événements-émis-par-steptick)).

### 3.1 Événements émis par `step(tick)`

```ts
export type GameEvent =
  | { type: 'BEAT'; tick: number; beat: number; isDownbeat: boolean }
  | { type: 'SPAWN'; x: number; y: number; token: MusicNoteToken }
  | { type: 'MOVE'; fromX: number; fromY: number; toX: number; toY: number; token: MusicNoteToken }
  | { type: 'TRANSPOSE'; x: number; y: number; token: MusicNoteToken }
  | { type: 'COLLECT'; x: number; y: number; token: MusicNoteToken }
  | { type: 'GOAL_PROGRESS'; levelId: string; progress: number; target: number; counts: number[] }
  | { type: 'LEVEL_COMPLETE'; levelId: string; nextLevelId?: string }
  | { type: 'BLOCKED'; x: number; y: number; token: MusicNoteToken };
```

| Événement | Émis quand | Coordonnées `(x, y)` |
| --- | --- | --- |
| `BEAT` | Sur chaque temps (`tick % ticksPerBeat === 0`), `isDownbeat` sur le premier temps de la mesure. Toujours **en premier** dans la liste du tick. Sert d'horloge à `audio/` et `render/`, indépendamment de l'usine. | — |
| `SPAWN` | La Source pose une particule sur la case devant sa sortie. | Case où la particule apparaît (devant la Source). |
| `MOVE` | Une particule passe d'une case à une autre (tapis → tapis, tapis → transpositeur, etc.). | `from` → `to`. |
| `TRANSPOSE` | Le Transpositeur applique `degree + 1` (tick de traitement, voir §3.3). `token` porte le degré **après** transposition. | Case du Transpositeur. |
| `COLLECT` | Le Collecteur absorbe une particule et la livre au bloc central (toujours, qu'elle compte ou non). C'est le seul événement sonore. | Case du Collecteur. |
| `GOAL_PROGRESS` | La demande avance : une particule remplit une part d'une forme (émis juste après son `COLLECT`), ou un temps juste remplit une part de combinaison (émis en fin de tick). Aussi émis avec `progress: 0` quand un motif cassé remet les parts à zéro. `progress` = total compté sur `target` ; `counts` = détail par part, dans l'ordre de `quotas`. | — |
| `LEVEL_COMPLETE` | La demande est remplie, une seule fois. Le niveau `nextLevelId` commence aussitôt (absent : écoute libre). | — |
| `BLOCKED` | Une particule n'a pas pu avancer ce tick (sur un tapis, un transpositeur **ou une Source**, voir §3.2). | Case de la machine qui retient la particule. |

Les nouvelles machines ajoutent les événements `SPLIT`, `FUSE`, `FUSE_FAIL` et `ECHO` : voir [`04-levels-progression.md`](./04-levels-progression.md#nouveaux-événements).

### 3.2 Comportement de la Source bloquée

À chaque cycle (`tick % interval === 0`) :

1. Si la Source ne retient aucune particule, elle **génère un nouveau token** (`degree`, `octaveOffset` de sa configuration, `shape` de son gisement, nouvel `id`).
2. Si la case devant sa sortie est libre, la particule y est posée → `SPAWN`.
3. Sinon, la Source **garde ce token** dans sa sortie et émet `BLOCKED` avec ce token, aux coordonnées de la Source (silencieux côté audio).
4. Au cycle suivant, elle retente avec **le même token** (pas de nouveau token tant que le précédent n'est pas sorti). Entre deux cycles, la Source ne fait rien.

### 3.3 Chronologie du Transpositeur

Le Transpositeur garde la particule **1 tick de plus** qu'un tapis. Exemple avec une particule qui entre au tick `t` :

| Tick | Tapis | Transpositeur |
| --- | --- | --- |
| `t` | `MOVE` vers le tapis | `MOVE` vers le transpositeur |
| `t + 1` | `MOVE` vers la case suivante | Traitement : `TRANSPOSE` (`degree + 1`), la particule reste sur place |
| `t + 2` | — | `MOVE` vers la case suivante (ou `BLOCKED` si elle est occupée) |

- La particule n'est acceptée que **par l'arrière** du Transpositeur.
- Tant qu'il contient une particule, le Transpositeur n'en accepte pas d'autre (un seul item par case).
- Il n'accepte **jamais un Accord** (particule fusionnée) : celle-ci reste bloquée devant (`BLOCKED`). Voir [`04-levels-progression.md`](./04-levels-progression.md#entrées-acceptées).
- **Dépassement de la gamme :** si la particule est déjà sur le dernier degré de la gamme (`degree: 4` en pentatonique), la transposition passe à **l'octave supérieure** : `degree` revient à `0` et `octaveOffset` augmente de 1 (ex : La4 → Do5).
  - Si `octaveOffset` vaut déjà `1` (octave maximale), la particule reste sur sa note (`degree: 4`, `octaveOffset: 1`) : le `TRANSPOSE` est quand même émis et la note rejouée.
- Conséquence musicale : deux Transpositeurs consécutifs espacent les notes Ré et Mi de 2 ticks (2 doubles-croches) au lieu de 1.

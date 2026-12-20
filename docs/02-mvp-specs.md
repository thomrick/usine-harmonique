# Spécifications du MVP — L'Usine Harmonique

## 1. Le Monde : une carte persistante (inspirée de Shapez)

- **Grille fixe de 100 × 100 cases**, que le joueur explore en zoomant (molette ou pincement) et en se déplaçant (WASD, flèches, clic molette ou Maj + glisser).
- **Gisements de formes :** des disques de cases portant une forme (cercle, carré ou triangle). Un gisement de chaque forme est proche du bloc central ; d'autres sont dispersés sur la carte. Configuration : `WORLD_MAP` dans `src/core/config/map.ts`.
- **Bloc central** (8 × 8 cases, au centre de la carte) : il reçoit tout ce que livrent les Collecteurs et affiche la demande du niveau en cours. Chaque côté offre **8 emplacements de Collecteur** ; au début du jeu, seuls les **4 emplacements centraux de chaque côté** sont ouverts (`openSlotsPerSide: 4`). **Un Collecteur est déjà attaché à chaque emplacement ouvert** (16 au départ) ; le joueur ne pose, ne déplace ni ne supprime de Collecteur. Les emplacements verrouillés restent vides et interdits à toute machine.
- **Monde persistant :** un niveau est une **demande** du bloc central. Quand elle est remplie, le niveau suivant commence aussitôt, dans le même monde : les machines posées restent.
- **L'usine tourne en permanence :** aucun bouton de lecture, de pause ou d'arrêt. Le jeu s'ouvre sur un **menu d'accueil** où l'on peut écouter le thème du jeu (voir [`03-audio-engine.md`](./03-audio-engine.md) §6) ; l'horloge de l'usine démarre au clic sur « Jouer » (le geste qu'exige l'audio du navigateur). On construit et modifie l'usine pendant qu'elle tourne.
- **Tempo :** 120 BPM par défaut (`WORLD_MAP.bpm`).
- **Sauvegarde automatique** dans le `localStorage` (clé `usine-harmonique:save`) : toutes les 2 secondes si la partie a changé, et quand la page est masquée ou fermée. Elle garde les machines posées (type, position, orientation), les niveaux terminés et le niveau en cours (par leur id), la progression avec le détail par part (`counts`), la cadence des Sources et les emplacements ouverts. Au chargement, on reprend au premier niveau non terminé : un niveau ajouté après la fin d'une partie lui est donc proposé. Elle ne garde ni les particules en circulation (l'usine les régénère), ni les Collecteurs (déduits des emplacements ouverts). Format versionné (`SAVE_VERSION`, actuellement 2 ; une sauvegarde v1 est migrée), vérifié au chargement par `core` (`src/core/save.ts`) : une sauvegarde invalide est ignorée, une machine qui n'a plus sa place est écartée. Le bouton « Nouvelle partie » (deux clics pour confirmer) efface la sauvegarde et repart d'un monde vide.
- **Forme = instrument** (voir [`01-music-system.md`](./01-music-system.md)) : cercle = guitare (mélodie), carré = basse (rythmique), triangle = charleston.

## 2. Les Machines du Niveau 1

Toutes les machines occupent 1 × 1 case. Le joueur pose et supprime les Sources et les Tapis ; les Collecteurs sont fournis par le bloc central.

| Machine | Pose | Rôle (core) | Son (audio) |
| --- | --- | --- | --- |
| **La Source** | Uniquement sur un gisement ; orientable. | Extrait la forme du gisement et émet une particule **Do** (`degree: 0`, la note de base) toutes les 4 ticks (une noire, `SOURCE_INTERVAL`) sur la case devant elle. Si cette case est occupée, elle garde la particule (voir [§3.2](#32-comportement-de-la-source-bloquée)). | Silencieuse. |
| **Le Tapis Roulant** | Partout sauf sur le bloc central (gisements compris). | Déplace une particule d'une case par tick (1 double-croche). Une seule particule à la fois ; si la case suivante est bloquée, elle reste sur place (`BLOCKED`). | Silencieux. |
| **Le Collecteur** | Déjà attaché à chaque emplacement **ouvert** du bloc central ; fixe, sans orientation. | Absorbe les particules qui entrent par n'importe quel côté et les livre au bloc central (`COLLECT`). Celles qui répondent à la demande font avancer le niveau (`GOAL_PROGRESS`, voir §2bis) ; les autres sont livrées sans compter, **sans pénalité** (sauf dans un motif, où un temps faux remet les parts à zéro). | Seule machine sonore : joue chaque particule reçue avec l'instrument de sa forme, sans effet. |

Le Transpositeur, le Diviseur, le Fusionneur et le Boucleur restent implémentés et testés (voir §3.3 et [`04-levels-progression.md`](./04-levels-progression.md)), mais aucun niveau ne les propose pour l'instant.

## 2bis. Les demandes du bloc central

Un niveau (`LevelDefinition`, `src/core/config/levels.ts`) demande une ou plusieurs **parts** (`quotas`) ; il est terminé quand toutes sont remplies. Les quatre niveaux construisent une seule usine, qui reste utile d'un niveau à l'autre.

- **Part d'une forme** (`shapes: ["triangle"]`, `count: 10`) : chaque particule de cette forme livrée compte, une à une, jusqu'au compte. Les notes ne comptent pas dans les niveaux actuels (une part peut encore exiger une note : `expectedNote`, `expectedChord`, `acceptedNotes`).
- **Part d'une combinaison** (`shapes: ["triangle", "circle"]`) : plusieurs formes qui arrivent au bloc **au même tick**. Elle n'existe que dans un niveau à **motif**.
- **Motif** (`pattern`), calé sur la mesure : sur le temps n de la partie (compté depuis le temps 1 ; un temps = une noire = 4 ticks), le bloc doit recevoir, en un seul tick, exactement les formes de `pattern[n % pattern.length]`. Les formes absentes du motif sont ignorées (elles jouent toujours). Un temps juste compte pour la part de sa combinaison, s'il y en a une ; un temps faux, manqué ou livré en deux ticks **remet toutes les parts à zéro** (`GOAL_PROGRESS` à 0) ; s'il livre le bon pas, il compte. Jugement en fin de tick : `src/core/resolve/rhythm.ts` ; comptage : `src/core/resolve/demand.ts`.
- **Affichage :** le bloc montre une colonne par part (forme ou combinaison, compteur) et, pour un motif, ses pas en petit, celui du temps en cours en pleine lumière ; le panneau indique les temps de chaque forme.

## 2ter. Cadence d'une Source

Une Source émet quand `tick % cadence === 0`. Le joueur règle la cadence d'une Source posée avec la touche **C** (sur la Source survolée) : **noire**, une particule à chaque temps (4 ticks, par défaut), ou **blanche**, un temps sur deux (8 ticks). Deux Sources de même cadence sont toujours en phase : on décale leurs arrivées par la longueur des tapis. Comme en solfège, l'icône de la Source est pleine à la noire et évidée à la blanche. La cadence est sauvegardée (champ `interval` optionnel d'une Source). Action core : `Simulation.cycleCadence(x, y)` ; refusée sur une case vide ou une autre machine.

## 2quater. Les niveaux

Chaque solution de référence (`tests/core/levels/level-N.test.ts`) part de l'usine laissée par les précédentes et n'y ajoute que le nécessaire, sans aucun `BLOCKED`.

| Niveau | Demande | Ce qu'il apprend | Solution de référence |
| --- | --- | --- | --- |
| 1 « Premier Rythme » (`rythme`) | 10 triangles | Extraire et relier : Source sur un gisement, tapis jusqu'à un Collecteur. | Source sur les triangles en (60, 50), 5 tapis jusqu'au Collecteur (54, 50). Terminé 41 ticks après la pose. |
| 2 « Mélodie » (`melodie`) | 10 triangles et 10 cercles | Plusieurs lignes en même temps ; la ligne du Niveau 1 remplit déjà sa part. | Source sur les cercles en (39, 49), 5 tapis jusqu'au Collecteur (45, 49), comme les triangles. Terminé 43 ticks après la pose. |
| 3 « Contretemps » (`contretemps`) | 10 triangle + cercle ; motif : triangle sur tous les temps, cercle avec lui sur les temps 2 et 4 | Arriver ensemble (lignes de même longueur) et un temps sur deux (cadence). | Une seule action : la Source des cercles passe à la blanche (C). Sa ligne a déjà la longueur de celle des triangles ; elle tombe sur les temps 2 et 4. Terminé 79 ticks après. |
| 4 « Le Groove » (`groove`) | 10 triangle + carré et 10 triangle + cercle ; motif : triangle sur tous les temps, carré sur les temps 1 et 3, cercle sur les temps 2 et 4 | Choisir le temps d'une ligne à la blanche : 4 tapis de plus la décalent d'un temps. | Source sur les carrés en (50, 35), à la blanche, 9 tapis jusqu'au Collecteur (50, 45) : un temps de plus que les autres lignes, donc les temps 1 et 3. Terminé 83 ticks après la pose. |

Contre-exemples testés : au Niveau 1, cercles et carrés ne comptent pas, un triangle compte quelle que soit sa note ; au Niveau 3, des cercles à chaque temps ou sur les temps 1 et 3 ne comptent pas, les carrés sont ignorés ; au Niveau 4, sans ligne de carrés, la part triangle + carré reste vide. Après le Niveau 4, l'usine passe en **écoute libre** : les livraisons continuent et jouent, sans demande.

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

# Spécifications du MVP — L'Usine Harmonique

## 1. Le Monde : une carte persistante (inspirée de Shapez)

- **Grille fixe de 100 × 100 cases**, que le joueur explore en zoomant (molette ou pincement) et en se déplaçant (WASD, flèches, clic molette ou Maj + glisser).
- **Gisements de formes :** des disques de cases portant une forme (cercle, carré ou triangle). Un gisement de chaque forme est proche du bloc central ; d'autres sont dispersés sur la carte. Configuration : `WORLD_MAP` dans `src/core/config/map.ts`.
- **Bloc central** (8 × 8 cases, au centre de la carte) : il reçoit tout ce que livrent les Collecteurs et affiche la demande du niveau en cours. Chaque côté offre **8 emplacements de Collecteur** ; au début du jeu, seuls les **4 emplacements centraux de chaque côté** sont ouverts (`openSlotsPerSide: 4`). **Un Collecteur est déjà attaché à chaque emplacement ouvert** (16 au départ) ; le joueur ne pose, ne déplace ni ne supprime de Collecteur. Les emplacements verrouillés restent vides et interdits à toute machine.
- **Monde persistant :** un niveau est une **demande** du bloc central. Quand elle est remplie, le niveau suivant commence aussitôt, dans le même monde : les machines posées restent.
- **L'usine tourne en permanence :** aucun bouton de lecture, de pause ou d'arrêt. Le navigateur n'autorisant l'audio qu'après un geste, l'horloge démarre au tout premier clic ou à la première touche, n'importe où sur la page. On construit et modifie l'usine pendant qu'elle tourne.
- **Tempo :** 120 BPM par défaut (`WORLD_MAP.bpm`).
- **Sauvegarde automatique** dans le `localStorage` (clé `usine-harmonique:save`) : toutes les 2 secondes si la partie a changé, et quand la page est masquée ou fermée. Elle garde les machines posées (type, position, orientation), les niveaux terminés et le niveau en cours (par leur id), la progression et les emplacements ouverts. Au chargement, on reprend au premier niveau non terminé : un niveau ajouté après la fin d'une partie lui est donc proposé. Elle ne garde ni les particules en circulation (l'usine les régénère), ni les Collecteurs (déduits des emplacements ouverts). Format versionné (`SAVE_VERSION`, actuellement 2 ; une sauvegarde v1 est migrée), vérifié au chargement par `core` (`src/core/save.ts`) : une sauvegarde invalide est ignorée, une machine qui n'a plus sa place est écartée. Le bouton « Nouvelle partie » (deux clics pour confirmer) efface la sauvegarde et repart d'un monde vide.
- **Forme = instrument** (voir [`01-music-system.md`](./01-music-system.md)) : cercle = guitare (mélodie), carré = basse (rythmique), triangle = charleston.

## 2. Les Machines du Niveau 1

Toutes les machines occupent 1 × 1 case. Le joueur pose et supprime les Sources et les Tapis ; les Collecteurs sont fournis par le bloc central.

| Machine | Pose | Rôle (core) | Son (audio) |
| --- | --- | --- | --- |
| **La Source** | Uniquement sur un gisement ; orientable. | Extrait la forme du gisement et émet une particule **Do** (`degree: 0`, la note de base) toutes les 4 ticks (une noire, `SOURCE_INTERVAL`) sur la case devant elle. Si cette case est occupée, elle garde la particule (voir [§3.2](#32-comportement-de-la-source-bloquée)). | Silencieuse. |
| **Le Tapis Roulant** | Partout sauf sur le bloc central (gisements compris). | Déplace une particule d'une case par tick (1 double-croche). Une seule particule à la fois ; si la case suivante est bloquée, elle reste sur place (`BLOCKED`). | Silencieux. |
| **Le Collecteur** | Déjà attaché à chaque emplacement **ouvert** du bloc central ; fixe, sans orientation. | Absorbe les particules qui entrent par n'importe quel côté et les livre au bloc central (`COLLECT`). Celles qui répondent à la demande font avancer le niveau (`GOAL_PROGRESS`) ; les autres sont livrées sans compter, **sans pénalité**. | Seule machine sonore : joue chaque particule reçue avec l'instrument de sa forme, sans effet. |

Le Transpositeur, le Diviseur, le Fusionneur et le Boucleur restent implémentés et testés (voir §3.3 et [`04-levels-progression.md`](./04-levels-progression.md)), mais aucun niveau ne les propose pour l'instant.

## 2bis. Le Niveau 1 : « Premiers Cercles »

- **Demande :** livrer **20 cercles Do** au bloc central (`shape: "circle"`, `expectedNote: 0`, `target: 20`).
- **Outils :** Source, Tapis (les Collecteurs sont déjà en place).
- **Tempo :** 120 BPM, gamme Do Majeur Pentatonique (Do, Ré, Mi, Sol, La).
- **Résolution :** poser une Source sur le gisement de cercles proche du bloc (centré en (38, 49)), la relier par des tapis à l'un des Collecteurs du bloc. Solution de référence (`tests/core/levels/level-1.test.ts`) : Source en (40, 49) vers la droite, tapis de (41, 49) à (44, 49), jusqu'au Collecteur en (45, 49) ; la 20ᵉ particule est livrée au tick 80, sans aucun `BLOCKED`.
- **Contre-exemple testé :** une Source sur le gisement de carrés livre des carrés, qui s'entendent (basse) mais ne comptent pas.
- **Fin :** `LEVEL_COMPLETE` est émis une seule fois, et le Niveau 2 commence aussitôt.

## 2ter. Le Niveau 2 : « Premier Rythme »

- **Demande :** livrer **30 triangles** au bloc central, **de n'importe quelle note** (`shape: "triangle"`, aucune attente de note, `target: 30`) : le triangle joue le charleston, qui n'a pas de hauteur.
- **Outils :** Source, Tapis.
- **Musique :** le monde est conservé, donc les cercles du Niveau 1 continuent d'arriver au bloc et de jouer la mélodie (ils ne comptent plus) ; le charleston vient s'ajouter par-dessus.
- **Résolution :** poser une Source sur le gisement de triangles proche du bloc (centré en (62, 50)) et la relier à un Collecteur du côté droit. Solution de référence (`tests/core/levels/level-2.test.ts`), posée juste après celle du Niveau 1 : Source en (60, 50) vers la gauche, tapis de (59, 50) à (55, 50), jusqu'au Collecteur en (54, 50) ; le 30ᵉ triangle est livré 124 ticks après la pose (tick 205 de la partie), sans aucun `BLOCKED`.
- **Contre-exemples testés :** cercles et carrés ne comptent pas ; un triangle compte quelle que soit sa note.
- **Fin :** le Niveau 3 commence aussitôt.

## 2quater. Le Niveau 3 : « Ligne de Basse »

- **Demande :** livrer **20 carrés Do** au bloc central (`shape: "square"`, `expectedNote: 0`, `target: 20`). Contrairement au charleston, la basse a une hauteur : on demande la note de base d'une Source, comme au Niveau 1.
- **Outils :** Source, Tapis.
- **Musique :** mélodie (cercles), charleston (triangles) et basse (carrés) jouent ensemble.
- **Résolution :** poser une Source sur le gisement de carrés au-dessus du bloc (centré en (50, 38)) et la relier à un Collecteur du côté haut. Solution de référence (`tests/core/levels/level-3.test.ts`), posée après celles des Niveaux 1 et 2 : Source en (50, 41) vers le bas, tapis de (50, 42) à (50, 44), jusqu'au Collecteur en (50, 45) ; le 20ᵉ carré est livré 81 ticks après la pose, sans aucun `BLOCKED`.
- **Contre-exemples testés :** un carré d'une autre note, les cercles et les triangles ne comptent pas.
- **Fin :** le Niveau 4 commence aussitôt.

## 2quinquies. Cadence d'une Source

Une Source émet quand `tick % cadence === 0`. Le joueur règle la cadence d'une Source posée avec la touche **C** (sur la Source survolée) : **noire**, une particule à chaque temps (4 ticks, par défaut), ou **blanche**, un temps sur deux (8 ticks). Deux Sources de même cadence sont toujours en phase : on décale leurs arrivées par la longueur des tapis. Comme en solfège, l'icône de la Source est pleine à la noire et évidée à la blanche. La cadence est sauvegardée (champ `interval` optionnel d'une Source). Action core : `Simulation.cycleCadence(x, y)` ; refusée sur une case vide ou une autre machine.

## 2sexies. Demandes de motif (Niveaux 4 à 6)

Les Niveaux 4 à 6 construisent le rythme pas à pas : d'abord arriver ensemble, puis tomber sur le bon temps, puis combiner.

- **Motif calé sur la mesure :** sur le temps n de la partie (compté depuis le temps 1, un temps = une noire = 4 ticks), le bloc central doit recevoir, **en un seul tick**, exactement les formes de `pattern[n % pattern.length]`. Les pas tombent donc toujours sur les mêmes temps de la mesure (pas 0 sur les temps 1 et 3 pour un motif de deux pas).
- **Formes ignorées :** les formes absentes du motif sont livrées et jouent, sans effet sur la série. Le monde étant conservé, les lignes des niveaux précédents n'ont pas à être démontées.
- **Série :** `target` compte les temps réussis d'affilée. Un temps faux, manqué ou livré en deux ticks remet la série à zéro (`GOAL_PROGRESS` à 0) ; s'il livre le bon pas, une nouvelle série commence à 1. Après un chargement, la série sauvegardée reprend si le temps suivant est juste. Les notes ne comptent pas.
- **Jugement :** `src/core/resolve/rhythm.ts`, en fin de tick, sur toutes les livraisons du tick.
- **HUD :** le bloc affiche les pas du motif, celui du temps en cours en pleine lumière ; le panneau indique les temps de chaque pas.

### Niveau 4 « Cercle et Charleston »

- **Motif :** triangle + cercle **à chaque temps** (`pattern: [["triangle", "circle"]]`), 16 temps d'affilée.
- **Notion :** arriver ensemble, c'est avoir des lignes de même longueur (deux Sources de même cadence sont en phase). Les carrés du Niveau 3 sont ignorés.
- **Solution de référence** (`tests/core/levels/level-4.test.ts`), à partir du monde des Niveaux 1 à 3 : la ligne des cercles (4 tapis) recule d'une case (Source en (39, 49), 5 tapis), comme celle des triangles. Niveau terminé 65 ticks après le changement, sans `BLOCKED`.

### Niveau 5 « Contretemps »

- **Motif :** triangle seul sur les **temps 1 et 3**, triangle + carré sur les **temps 2 et 4** (`pattern: [["triangle"], ["triangle", "square"]]`), 16 temps d'affilée.
- **Notion :** la cadence (§2quinquies) met le carré un temps sur deux ; la longueur de sa ligne choisit lequel : 4 tapis de plus ou de moins font passer des temps 1 et 3 aux temps 2 et 4. Les cercles sont ignorés.
- **Solution de référence** (`level-5.test.ts`) : Source des carrés déplacée en (50, 39), 5 tapis, à la blanche. Niveau terminé 67 ticks après le changement, sans `BLOCKED`.
- **Contre-exemples testés :** des carrés à chaque temps, ou à la blanche sur les temps 1 et 3, ne font pas de série.

### Niveau 6 « Le Groove »

- **Motif :** triangle + cercle sur les temps 1 et 3, triangle + carré sur les temps 2 et 4, 16 temps d'affilée.
- **Notion :** réunir les deux niveaux précédents : cercles et carrés à la blanche, sur des temps opposés.
- **Solution de référence** (`level-6.test.ts`) : Source des cercles déplacée en (35, 49), 9 tapis (un temps de plus que les carrés), à la blanche. Niveau terminé 63 ticks après le changement, sans `BLOCKED`.
- **Fin :** c'est pour l'instant le dernier niveau : l'usine passe ensuite en **écoute libre** (les livraisons continuent et jouent, sans demande).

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
  | { type: 'GOAL_PROGRESS'; levelId: string; progress: number; target: number }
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
| `GOAL_PROGRESS` | La particule livrée répond à la demande du niveau (bonne forme, bonne note en [index absolu](./04-levels-progression.md#index-absolu-dune-note)). `progress` = particules valides livrées (cumulées, jamais remises à 0). Émis juste après le `COLLECT`. | — |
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

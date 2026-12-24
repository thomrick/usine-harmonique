# Spécifications — L'Usine Harmonique

> Refonte « Mesures » (décembre 2026) : ce document décrit le jeu actuel, arrêté au Niveau 5. Les raisons sont dans le [Journal des décisions](./04-levels-progression.md#journal-des-décisions), n° 66 et suivants.

## 1. Le Monde

- **Grille de 200 × 200 cases**, persistante d'un niveau à l'autre, avec le **bloc central** (8 × 8) au milieu : c'est l'unique **Récepteur**, avec **6 entrées** fixes par côté (les emplacements des coins sont verrouillés) (`src/core/config/world-map.ts`).
- **Gisements répartis au hasard** : environ 80 taches irrégulières, espacées d'au moins 13 cases. La répartition est entièrement fixée par une **graine**, tirée à chaque nouvelle partie et gardée dans la sauvegarde. Du centre vers le bord :
  - **percussions** (début de partie) : un gisement de triangles et un de Mesures garantis à 14–18 cases, un de caisse claire et un de grosse caisse à 18–22, dans quatre directions différentes, puis d'autres jusqu'à 40 ;
  - **basse** (milieu de partie), de 44 à 68 cases ;
  - **mélodie** (fin de partie), à partir de 72 cases.
  - Basse et mélodie sont présentes à leurs **15 hauteurs** (5 degrés × 3 octaves) sur chaque carte. Des Mesures se trouvent partout.
- **Ressources** : Mesures, triangles (charleston), losanges (caisse claire), hexagones (grosse caisse), et, avec une note, cercles (mélodie) et carrés (basse). Chaque forme a sa couleur de gisement (`DEPOSIT_COLORS`).
- **Aucun réglage de vitesse ni de hauteur** : on construit et on assemble. Tempo fixe, 100 BPM ; 1 tick = 1 double-croche.
- **Sauvegarde automatique** (`SAVE_VERSION` = 5, clé `usine-harmonique:save:mesures`). Les parties des anciennes cartes gardent leur propre clé, intacte. Particules, Notes en machine et file ne sont pas sauvegardées.

## 2. Ce qui circule

- **Note** : une forme, jouée par son instrument (`SHAPE_VOICES`).
- **Mesure** (`BarToken`) : une bande de papier blanc fermée par deux barres, à **8 cases** (une croche chacune). Vierge à l'extraction ; une case imprimée prend la couleur de sa Note.
- **Portée** (`StaveToken`) : des Mesures assemblées l'une sur l'autre, tenues par deux attaches vertes, dont les Notes sont jouées en même temps.

## 3. Les Machines

| Machine | Rôle |
| --- | --- |
| **Source** | Sur un gisement. Rythme fixe : une Note par temps (4 ticks), ou une Mesure toutes les 16 ticks. |
| **Tapis** | Une case par tick, de tous les côtés sauf par sa sortie. |
| **Imprimeur** (Niveau 2) | 8 × 1 cases, voir ci-dessous. |
| **Assembleur** (Niveau 4) | Deux Mesures ou Portées → une Portée, voir ci-dessous. |
| **Récepteur** | Le bloc central et ses 24 entrées, voir ci-dessous. |

Transpositeur, Diviseur, Fusionneur et Boucleur restent implémentés et testés dans `core`, sans être proposés.

### L'Imprimeur (`src/core/printer.ts`, `resolve/printer.ts`)

- La Mesure entre **par l'arrière** (emplacement 1) et sort **par l'avant** (emplacement 8). Chaque case est l'emplacement de Notes en regard de la case de même rang ; elle reçoit ses Notes par l'un ou l'autre des **longs côtés**.
- **Mesure reçue** → elle est imprimée aussitôt avec les Notes disponibles, une par emplacement (`PRINT`). Un emplacement vide laisse un silence : la machine n'attend pas.
- **Note reçue** → elle occupe son emplacement (`STOCK`), **une seule à la fois** : les suivantes attendent sur le tapis.
- **Sortie bloquée** → la machine ne contient qu'une Mesure ; la suivante attend sur le tapis d'entrée.
- **Une Mesure passée dans un Imprimeur est « Imprimée »** (`printed`), qu'elle ait reçu des Notes ou non : aucun Imprimeur ne l'accepte plus, elle reste bloquée devant. Ses deux barres prennent la couleur de l'Imprimeur. Compléter une Mesure sera le rôle d'une future machine.
- Il pivote autour de sa case arrière, si la place est libre.

### L'Assembleur (`src/core/resolve/assembler.ts`)

- Une case. Deux entrées de **Mesures ou de Portées**, dans toutes les combinaisons, sur ses côtés opposés (gauche et droit), une sortie vers l'avant : toujours une **Portée**, avec toutes les Mesures reçues.
- La première arrivée attend sa partenaire, sans limite de temps ; une seule par côté, les suivantes attendent sur le tapis.
- À l'arrivée de la seconde, la Portée se forme (`ASSEMBLE`) et sort au tick suivant. Tant qu'elle est bloquée, plus rien n'entre.
- Les Notes sont refusées. Une Portée n'entre pas dans un Imprimeur.

### Le Récepteur (`src/core/resolve/receiver.ts`)

- **Note reçue** → jouée à l'instant (`PLAY`) : le rythme est celui de la ligne.
- **Mesure reçue** → jouée aussitôt, une case toutes les 2 ticks (`BAR_START`, `PLAY`, `BAR_END`), sans recalage sur le temps.
- **Portée reçue** → comme une Mesure (même file, même durée), les Notes de ses Mesures ensemble.
- **Mesure reçue pendant une autre** → elle attend, puis s'enchaîne sans trou. File de **4** ; au-delà, les Mesures attendent sur le tapis.
- **Une seule lecture** pour tout le bloc : deux Mesures ne se superposent jamais. Arrivées au même tick, elles s'empilent par priorité d'entrée : **gauche** (de bas en haut), **haut** (de gauche à droite), **droite** (de haut en bas), **bas** (de droite à gauche), soit le tour du bloc dans le sens des aiguilles d'une montre (`hubSlots`). De même pour la dernière place de la file.
- Une Note reçue pendant une Mesure est jouée aussitôt, par-dessus.
- En haut de l'écran, le **séquenceur** (`src/ui/sequence.ts`, `sequencer-panel.ts`) montre une mesure de ce qui est joué : une ligne par voix entendue, une case par double-croche. Notes de la Mesure pleines, Notes seules en contour, liseré rouge sous ce qui casse la série.
- Au centre du bloc : la Mesure en cours avec son curseur, et les Mesures en attente au-dessous.

## 4. Les niveaux

Une demande compte des livraisons ; ce qui ne correspond pas est joué sans compter. **Série** : quand un niveau demande des Mesures ou des Portées, elles doivent se suivre. Toute autre livraison (Note seule, Mesure mal imprimée, Mesure à la place d'une Portée) remet le compte à zéro (`SERIES_BREAK`). La ligne du Niveau 1 est donc à couper. Solutions de référence : `tests/core/levels/solutions.ts`, sur la carte de la graine 3.

| Niveau | Demande | Outils |
| --- | --- | --- |
| 1 « Le Charleston » | 16 Notes ▲ livrées directement | Source, Tapis |
| 2 « La Mesure » | 8 Mesures avec ▲ exactement aux cases 1, 3, 5 et 7 (chaque temps) | + Imprimeur |
| 3 « Croches » | 8 Mesures avec ▲ dans les 8 cases, imprimées en une fois (le charleston du thème) | les mêmes |
| 4 « La Portée » | 8 Portées : le charleston du niveau 3 et une caisse claire ◆ aux cases 3 et 7 (temps 2 et 4), l'une sur l'autre dans n'importe quel ordre | + Assembleur |
| 5 « La Batterie » | 8 Portées de trois Mesures : celles du niveau 4 et une grosse caisse ⬢ aux cases 1, 5 et 6 (la batterie du thème) | les mêmes |

Le Diviseur viendra dans un prochain niveau, pour factoriser l'usine ; d'ici là, le joueur exploite plusieurs Sources et gisements.

Ensuite : écoute libre. La suite reste à concevoir.

## 5. Spécifications de Simulation (`src/core/`) pour éviter les bugs

Voici les règles techniques à imposer pour que la grille se comporte de façon 100 % déterministe :

1. **Ordre de résolution d'un tick (De l'aval vers l'amont) :**
   - **Étape 1 :** Le Récepteur absorbe les particules prêtes à ses entrées, par ordre de priorité.
   - **Étape 2 :** Les Transpositeurs et Tapis tentent de pousser leur particule vers la case cible (en commençant par les cases les plus proches des collecteurs, ou via un système de réservation de case sur le tick en cours) pour éviter qu'un tapis ne bloque artificiellement celui de derrière.
   - **Étape 3 :** Les Sources génèrent une nouvelle particule si `tick % interval === 0` et que la case devant est libre.
   - **Étape 4 :** Le Récepteur avance la lecture de sa Mesure ; une Mesure reçue pendant le tick peut commencer aussitôt.
2. **Un seul item par case :** Une case `(x, y)` ne peut jamais contenir deux particules simultanément.
3. **Événements émis par `step(tick)`** (voir [§5.1](#51-événements-émis-par-steptick)).

### 5.1 Événements émis par `step(tick)`

Types : `src/core/events.ts`.

| Événement | Émis quand | Coordonnées `(x, y)` |
| --- | --- | --- |
| `BEAT` | Sur chaque temps (`tick % ticksPerBeat === 0`), `isDownbeat` sur le premier temps de la mesure. Toujours **en premier** dans la liste du tick. Sert d'horloge à `audio/` et `render/`, indépendamment de l'usine. | — |
| `SPAWN` | La Source pose une particule sur la case devant sa sortie. | Case où la particule apparaît (devant la Source). |
| `MOVE` | Une particule passe d'une case à une autre (tapis → tapis, tapis → transpositeur, etc.). | `from` → `to`. |
| `TRANSPOSE` | Le Transpositeur applique `degree + 1` (tick de traitement, voir §5.3). `token` porte le degré **après** transposition. | Case du Transpositeur. |
| `COLLECT` | Le Récepteur absorbe une Note ou une Mesure (qu'elle compte ou non). | Entrée du Récepteur. |
| `PLAY` | Le Récepteur joue une Note : reçue seule, ou case en cours de sa Mesure. C'est le seul événement sonore. | Entrée du Récepteur. |
| `BAR_START` / `BAR_END` | Début et fin de lecture d'une Mesure. | Entrée du Récepteur. |
| `STOCK` | Une Note occupe un emplacement d'Imprimeur. | Case de l'emplacement. |
| `PRINT` | L'Imprimeur imprime une Mesure ; `token` = la Mesure imprimée. | Case arrière de l'Imprimeur. |
| `ASSEMBLE` | L'Assembleur réunit ses deux entrées (`inputs`) ; `token` = la Portée. | Case de l'Assembleur. |
| `SERIES_BREAK` | `token`, hors motif, casse la série demandée ; `lost` = livraisons perdues. | Entrée du Récepteur. |
| `GOAL_PROGRESS` | Une livraison remplit une part de la demande (juste après son `COLLECT`). `progress` = total compté sur `target` ; `counts` = détail par part. | — |
| `LEVEL_COMPLETE` | La demande est remplie, une seule fois. Le niveau `nextLevelId` commence aussitôt (absent : écoute libre). | — |
| `BLOCKED` | Une particule n'a pas pu avancer ce tick (sur un tapis, un transpositeur **ou une Source**, voir §5.2). | Case de la machine qui retient la particule. |

Les nouvelles machines ajoutent les événements `SPLIT`, `FUSE`, `FUSE_FAIL` et `ECHO` : voir [`04-levels-progression.md`](./04-levels-progression.md#nouveaux-événements).

### 5.2 Comportement de la Source bloquée

À chaque cycle (`tick % interval === 0`) :

1. Si la Source ne retient aucune particule, elle **génère un nouveau token** (`degree`, `octaveOffset` de sa configuration, `shape` de son gisement, nouvel `id`).
2. Si la case devant sa sortie est libre, la particule y est posée → `SPAWN`.
3. Sinon, la Source **garde ce token** dans sa sortie et émet `BLOCKED` avec ce token, aux coordonnées de la Source (silencieux côté audio).
4. Au cycle suivant, elle retente avec **le même token** (pas de nouveau token tant que le précédent n'est pas sorti). Entre deux cycles, la Source ne fait rien.

### 5.3 Chronologie du Transpositeur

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

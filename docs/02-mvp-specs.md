# Spécifications du MVP — L'Usine Harmonique

## 1. Les 4 Machines du Prototype (La Base)

Pour ce premier jalon, toutes les machines occupent 1×1 case sur la grille et possèdent une orientation (`UP`, `RIGHT`, `DOWN`, `LEFT`).

Les machines introduites aux Niveaux 2 à 5 (Diviseur, Fusionneur, Boucleur) sont spécifiées dans [`04-levels-progression.md`](./04-levels-progression.md).

| Machine | Rôle Logistique (core) | Rôle Musical (audio) | Règle de fonctionnement |
| --- | --- | --- | --- |
| **1. La Source** *(Fixe sur la carte)* | Émet une particule brute à intervalle régulier (ex : tous les 4 ticks = chaque noire). | Joue sa note à chaque émission (`degree`, `octaveOffset` et timbre définis par le niveau ; au Niveau 1 : Do, `degree: 0`, timbre `sine`). | Ne peut pas recevoir d'item. Si la case devant sa sortie est occupée, elle attend le prochain cycle (et émet un léger clic étouffé). Voir [§3.2](#32-comportement-de-la-source-bloquée). |
| **2. Le Tapis Roulant** *(Posable par le joueur)* | Déplace une particule d'une case dans sa direction à chaque tick (1 double-croche). | Silencieux par défaut (pour laisser la musique respirer). | Ne peut contenir qu'une seule particule à la fois. Si la case suivante est bloquée, la particule reste sur place et émet un léger bruit de frottement percussif (tick étouffé). |
| **3. Le Transpositeur** *(Posable par le joueur)* | Reçoit une particule par l'arrière, la transforme et l'expulse vers l'avant au tick suivant. | Monte la hauteur de +1 degré dans la gamme (`degree + 1`) et joue la nouvelle note au passage. | Cooldown de 1 tick de traitement : la particule reste 1 tick de plus dans la machine qu'un tapis avant d'en sortir. Permet de créer des gammes ascendantes ou des arpèges en en chaînant plusieurs. Voir [§3.3](#33-chronologie-du-transpositeur). |
| **4. Le Collecteur** *(Fixe sur la carte)* | Absorbe les particules qui entrent par n'importe quel côté et valide l'objectif du niveau. | • **Bonne note :** joue la note avec une belle réverbération longue.<br>• **Mauvaise note :** joue un demi-ton dissonant et détruit la particule. | Chaque collecteur affiche la couleur (degré) attendue. Il a un compteur (ex : 0 / 8 particules valides). Variantes (ensemble de notes, accord, contrainte de temps) : voir [`04-levels-progression.md`](./04-levels-progression.md#extensions-des-types-et-configurations). |

## 2. Le Niveau 1 : « Premier Accord » (Tutoriel Guidé)

L'objectif de ce niveau est d'apprendre au joueur que **la distance = le rythme** et que **le transpositeur = la mélodie**.

### Paramètres du niveau

- **Grille :** 10 × 6 cases.
- **Tempo :** 110 BPM (gamme : Do Majeur Pentatonique — Do, Ré, Mi, Sol, La).
- **Outils disponibles :** Tapis roulant (illimité), Transpositeur (illimité).

### Disposition initiale sur la carte

- Une **Source** en `(1, 2)` orientée vers la droite (`RIGHT`), qui émet un Do (`degree: 0`, couleur Bleue) tous les 4 ticks.
- Un **Collecteur** en `(8, 2)` qui demande 8 particules de Mi (`degree: 2`, couleur Jaune).

### Comment le joueur résout le niveau

1. S'il relie directement la Source au Collecteur avec des tapis, il entend un Do régulier toutes les noires, mais le Collecteur rejette les particules (dissonance) car il veut du Mi (`degree: 2`).
2. Le joueur doit donc intercaler 2 Transpositeurs sur le chemin (Do (0) → +1 → Ré (1) → +1 → Mi (2)).
3. **Le moment « Eurêka » :** Selon l'endroit où il place les deux transpositeurs sur la ligne de 6 cases, il entend un motif rythmique différent (Do - Ré - Mi serré sur les doubles-croches, ou espacé sur les temps) avant que la note finale n'atteigne le Collecteur !

### Condition de victoire

Le Collecteur reçoit **8 particules valides d'affilée** : sa jauge atteint 8/8.

- Chaque particule valide incrémente la jauge de 1 (`COLLECT_SUCCESS` avec le nouveau `progress`).
- **Toute particule invalide remet la jauge à 0** (`COLLECT_FAIL`). Le joueur doit donc obtenir une chaîne stable, pas seulement 8 réussites au total.
- Le niveau est gagné au tick où `progress === target`.

## 3. Spécifications de Simulation (`src/core/`) pour éviter les bugs

Voici les règles techniques à imposer pour que la grille se comporte de façon 100 % déterministe :

1. **Ordre de résolution d'un tick (De l'aval vers l'amont) :**
   - **Étape 1 :** Les Collecteurs absorbent les particules qui leur font face.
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
  | { type: 'COLLECT_SUCCESS'; x: number; y: number; token: MusicNoteToken; progress: number; target: number }
  | { type: 'COLLECT_FAIL'; x: number; y: number; token: MusicNoteToken }
  | { type: 'BLOCKED'; x: number; y: number; token: MusicNoteToken };
```

| Événement | Émis quand | Coordonnées `(x, y)` |
| --- | --- | --- |
| `BEAT` | Sur chaque temps (`tick % ticksPerBeat === 0`), `isDownbeat` sur le premier temps de la mesure. Toujours **en premier** dans la liste du tick. Sert d'horloge à `audio/` et `render/`, indépendamment de l'usine. | — |
| `SPAWN` | La Source pose une particule sur la case devant sa sortie. | Case où la particule apparaît (devant la Source). |
| `MOVE` | Une particule passe d'une case à une autre (tapis → tapis, tapis → transpositeur, etc.). | `from` → `to`. |
| `TRANSPOSE` | Le Transpositeur applique `degree + 1` (tick de traitement, voir §3.3). `token` porte le degré **après** transposition. | Case du Transpositeur. |
| `COLLECT_SUCCESS` | Le Collecteur absorbe une particule valide (bonne note en [index absolu](./04-levels-progression.md#index-absolu-dune-note)). `progress` = nouvelle valeur de la jauge. | Case du Collecteur. |
| `COLLECT_FAIL` | Le Collecteur absorbe et détruit une particule invalide. La jauge repasse à 0. | Case du Collecteur. |
| `BLOCKED` | Une particule n'a pas pu avancer ce tick (sur un tapis, un transpositeur **ou une Source**, voir §3.2). | Case de la machine qui retient la particule. |

Les nouvelles machines ajoutent les événements `SPLIT`, `FUSE`, `FUSE_FAIL` et `ECHO` : voir [`04-levels-progression.md`](./04-levels-progression.md#nouveaux-événements).

### 3.2 Comportement de la Source bloquée

À chaque cycle (`tick % interval === 0`) :

1. Si la Source ne retient aucune particule, elle **génère un nouveau token** (`degree`, `octaveOffset` et `timbre` de sa configuration, `echo: 0`, nouvel `id`).
2. Si la case devant sa sortie est libre, la particule y est posée → `SPAWN`.
3. Sinon, la Source **garde ce token** dans sa sortie et émet `BLOCKED` avec ce token, aux coordonnées de la Source (clic étouffé côté audio).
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

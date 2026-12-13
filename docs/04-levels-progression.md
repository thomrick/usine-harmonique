# Progression des Niveaux — L'Usine Harmonique

Après le Niveau 1 « Premier Accord » (voir [`02-mvp-specs.md`](./02-mvp-specs.md)), chaque niveau introduit **une nouvelle machine** qui enrichit à la fois le vocabulaire musical et les mécaniques d'automatisation. Le Niveau 5 sert d'examen et combine les 7 machines.

## Vue d'ensemble de la progression

| Niveau | Titre | Nouvelle Machine | Concept Musical | Concept d'Automatisation |
| --- | --- | --- | --- | --- |
| 2 | Contrepoint | Le Diviseur (Splitter) | Polyphonie à 2 voix & stéréo/alternance | Séparer un flux rapide en deux lignes parallèles |
| 3 | L'Accord Parfait | Le Fusionneur (Chord Combiner) | Harmonie & synchronisation verticale | Synchroniser les longueurs de tapis (timing) |
| 4 | L'Écho Infini | Le Boucleur (Looper / Delay) | Ostinato & canon rythmique | Réinjecter une ressource dans une boucle fermée |
| 5 | La Symphonie Mécanique | *(Synthèse des 7 machines)* | Composition complète (Basse + Arpège + Accord) | Optimisation multi-flux sans goulot |

---

## Niveau 2 : « Contrepoint » (Introduction du Diviseur)

### La nouvelle machine — Le Diviseur (Splitter)

- **Logique :** 1 entrée, 2 sorties (Gauche et Droite par rapport à son orientation). Il envoie la 1ʳᵉ particule à gauche, la 2ᵉ à droite, et ainsi de suite en alternance.
- **Son :** Émet un léger clic percussif (`perc`) à chaque aiguillage.

### Configuration du niveau

- **Grille :** 12 × 8.
- **Gamme :** La Mineur Pentatonique (A3).
- **Tempo :** 115 BPM.
- **Carte :**
  - 1 **Source rapide** : émet un La tous les 2 ticks (= croches).
  - 2 **Collecteurs** : l'un demande 6 notes de Do (`degree: 1`), l'autre 6 notes de Mi (`degree: 3`).

### La résolution & le plaisir

- Le joueur place un Diviseur devant la Source pour séparer le flux rapide en deux flux lents (tous les 4 ticks), puis met 1 Transpositeur sur la branche du haut et 3 Transpositeurs sur celle du bas.
- **Résultat musical :** au lieu d'une seule ligne monotone, l'usine joue un dialogue à deux voix (Do - Mi - Do - Mi) en contrepoint !

---

## Niveau 3 : « L'Accord Parfait » (Introduction du Fusionneur)

### La nouvelle machine — Le Fusionneur (Combiner)

- **Logique :** 2 entrées latérales (Gauche et Droite), 1 sortie centrale. Lorsqu'une particule arrive sur une entrée, elle est mise en attente (**max 2 ticks de tolérance**). Si une seconde particule arrive sur l'autre entrée dans cette fenêtre, elles fusionnent en une particule d'Accord (`chordDegrees: [degA, degB]`). Si elle attend trop longtemps, elle est rejetée (dissonance).
- **Son :** Joue les deux notes simultanément avec une enveloppe riche.

### Configuration du niveau

- **Grille :** 12 × 8.
- **Gamme :** Do Majeur Pentatonique (C4).
- **Tempo :** 105 BPM.
- **Carte :**
  - 1 **Source** : émet un Do tous les 4 ticks.
  - 1 **Collecteur** : exige 6 Accords de tierce [Do, Mi] (`chordDegrees: [0, 2]`).

### La résolution & le plaisir

- C'est le premier vrai **puzzle de synchronisation rythmique** : le joueur doit diviser le flux en deux chemins, mettre 2 Transpositeurs sur une branche (pour obtenir Mi), et rallonger l'autre branche de 2 cases de tapis pour compenser le temps de traitement des Transpositeurs afin que les deux notes arrivent exactement sur le même tick dans le Fusionneur !

---

## Niveau 4 : « L'Écho Infini » (Introduction du Boucleur)

### La nouvelle machine — Le Boucleur (Looper)

- **Logique :** Possède un compteur interne configurable ou fixe (ex : 2 cycles). La 1ʳᵉ fois qu'une particule le traverse, il la laisse passer tout droit et en crée une copie décalée vers sa sortie secondaire (qui peut être rebouclée en amont). La 2ᵉ fois, la particule sort définitivement.
- **Son :** Agit comme un délai musical (écho) en baissant légèrement la vélocité de la copie.

### Configuration du niveau

- **Grille :** 14 × 8.
- **Gamme :** Ré Dorien (D4).
- **Tempo :** 120 BPM.
- **Carte :**
  - 1 **Source très lente** : émet un Ré seulement tous les 8 ticks (= toutes les 2 mesures).
  - 1 **Collecteur** : demande un rythme soutenu (12 notes de Mi, Fa, La en continu).

### La résolution & le plaisir

- La Source étant trop lente, le joueur doit créer une **boucle fermée** avec des tapis, un Boucleur et un Transpositeur : chaque particule tourne en rond en montant d'un degré à chaque tour (Ré → Mi → Fa → La), créant un arpège hypnotique qui alimente le Collecteur en continu à partir d'une seule impulsion de départ.

---

## Niveau 5 : « La Symphonie Mécanique » (Niveau Examen)

### Objectif

Combiner toutes les mécaniques apprises pour orchestrer un morceau complet à **3 pistes**.

### Configuration du niveau

- **Grille :** 16 × 10.
- **Gamme :** Fa Majeur Pentatonique (F3).
- **Tempo :** 118 BPM.
- **Carte :**
  - **Source A** (Grave, timbre `pluck`) : émet une basse lente (Fa3) tous les 8 ticks.
  - **Source B** (Médium, timbre `sine`) : émet un Fa4 tous les 2 ticks.
  - **3 Collecteurs distincts** à alimenter simultanément :
    1. Un collecteur de **Basse** (Fa3 sur les temps forts).
    2. Un collecteur de **Mélodie** (Do5 issu d'une boucle d'arpège).
    3. Un collecteur d'**Accords** ([La4, Do5] synchronisés via un Fusionneur).

### Condition de victoire

- Les 3 collecteurs doivent atteindre **100 %** sans aucun blocage de tapis pendant **2 mesures complètes**.
- Une fois validé, l'usine passe en mode **« Écoute Libre »** où le joueur peut admirer et écouter sa création tourner à l'infini.

---

## Points à clarifier avant implémentation

Les consignes ci-dessus sont reprises telles quelles. En les confrontant aux règles déjà spécifiées ([`01-music-system.md`](./01-music-system.md), [`02-mvp-specs.md`](./02-mvp-specs.md)), plusieurs points restent à trancher :

1. **Niveau 3 — décalage introduit par le Diviseur :** le Diviseur alterne gauche/droite, donc avec une Source toutes les 4 ticks, les deux branches reçoivent leurs particules à **4 ticks d'écart** (gauche : `t`, `t+8`… ; droite : `t+4`, `t+12`…). La compensation « 2 transpositeurs ↔ 2 cases de tapis » suppose une arrivée simultanée dans le Diviseur ; il faut soit ajuster la solution attendue (écart réel à compenser), soit préciser la fenêtre de tolérance du Fusionneur.
2. **Niveau 4 — durée :** 8 ticks = une demi-mesure (1 mesure = 16 ticks), et non 2 mesures.
3. **Niveau 4 — gamme à 7 degrés :** Ré Dorien a 7 degrés alors que `MusicNoteToken.degree` est borné à `0..4` (pentatonique) et que le dépassement d'octave est défini sur `degree: 4`. Avec un Transpositeur `+1`, l'arpège serait Ré → Mi → Fa → **Sol** → La.
4. **Niveau 4 — Collecteur multi-notes :** le Collecteur actuel attend un seul degré ; « 12 notes de Mi, Fa, La » demande un Collecteur acceptant un ensemble de degrés (ou une séquence ordonnée ?).
5. **Niveau 4 — Boucleur :** le compteur « 2 cycles » ne permet qu'une seule réinjection, alors que l'arpège attendu nécessite au moins 3 tours. Préciser aussi le comportement si la sortie secondaire est bloquée.
6. **Niveau 5 — objectifs chiffrés :** les quantités cibles de chaque Collecteur (« 100 % » de combien ?) et la définition de « Fa3 sur les temps forts » (contrainte de tick d'arrivée ?) ne sont pas précisées. Le timbre par Source (`pluck` / `sine`) est une nouvelle propriété à porter par la Source ou le token.
7. **Diviseur — sortie bloquée :** si la sortie visée par l'alternance est occupée, le Diviseur attend-il ou bascule-t-il sur l'autre sortie ?

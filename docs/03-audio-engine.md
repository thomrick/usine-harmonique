# 03-audio-engine.md — Moteur Audio & Mixage (Tone.js)

## 1. Principes Directeurs
Le module `src/audio/` traduit les événements déterministes émis par `src/core/` en sons musicaux précis et lisibles.
- **Seul le Collecteur joue** : la musique est celle que l'usine du joueur livre aux collecteurs. Sources, tapis, Transpositeurs, Diviseurs, Fusionneurs et Boucleurs sont silencieux, ainsi que les blocages (voir le Journal des décisions, n° 22, dans `04-levels-progression.md`).
- **Zéro logique de jeu** : L'audio ne modifie jamais l'état de la simulation. Il ne fait qu'écouter les `GameEvent[]` et lire la configuration musicale du niveau.
- **Horloge Maître Unique** : `Tone.Transport` est la seule horloge rythmique du jeu.
  - Subdivisions : `1 tick = "16n"` (une double-croche).
  - La boucle principale déclenche `core.step(tick)` à l'intérieur du callback de `Tone.Transport.scheduleRepeat(..., "16n")` en utilisant le paramètre `time` fourni par Tone.js (précision *sample-accurate*).

---

## 2. Chaîne de Mixage & Protection (Master Bus)
Plusieurs collecteurs peuvent jouer sur le même tick. La chaîne reste sans effet :

```text
[Guitare (cercle)]     ──┐
[Basse (carré)]        ──┼──► [Limiteur (-1 dB)] ──► Destination
[Charleston (triangle)]──┘
```

- **Master Limiter** : `new Tone.Limiter(-1).toDestination()` obligatoire en fin de chaîne : c'est une protection contre la saturation, pas un effet.
- **Aucun effet** : ni réverbération, ni compresseur, ni filtre, ni résonance. La note reçue est jouée telle quelle.

---

## 3. Gestion de la Polyphonie & Anti-Mitraillette
Pour garantir des performances fluides dans le navigateur :
1. **Un instrument par forme** (`src/audio/instruments.ts`) :
   - `circle` → **guitare** : corde pincée `Tone.PluckSynth` (Karplus-Strong), à la hauteur de la note.
   - `square` → **basse** : corde pincée plus sourde, **une octave plus bas** que la note.
   - `triangle` → **charleston fermé** : `Tone.MetalSynth` très court ; la hauteur n'est pas jouée.
   - `PluckSynth` est monophonique : chaque instrument à cordes tourne sur 6 cordes (tourniquet) pour jouer plusieurs notes à la fois (Accords, plusieurs collecteurs).
2. **Événement sonore** : seul `COLLECT` joue, toujours (que la particule compte pour la demande ou non), à vélocité fixe. Tous les autres événements sont silencieux.
3. **Anti-doublement** : si deux collecteurs reçoivent la même note de la même forme sur le même `tick`, elle n'est jouée qu'une seule fois (éviter le doublement de phase).

---

## 4. Mapping Gammes & Fréquences
Le module audio convertit `degree` et `octaveOffset` en note jouable selon la gamme du niveau actif :

```typescript
export interface ScaleConfig {
  root: string;        // ex: "C4"
  intervals: number[]; // ex: [0, 2, 4, 7, 9] pour Do Majeur Pentatonique
}
```

- **Calcul de la note** : À partir de la note fondamentale MIDI (`Tone.Frequency(scale.root).toMidi()`), ajouter `scale.intervals[degree % scale.intervals.length] + (Math.floor(degree / scale.intervals.length) + octaveOffset) * 12`, puis reconvertir avec `Tone.Frequency(midi, "midi").toNote()`.

---

## 5. Cycle de Vie Audio (Navigateur)
- **Menu d'accueil** : le jeu s'ouvre sur un menu et **le thème démarre aussitôt** (§6). Si le navigateur retient l'audio jusqu'au premier geste, une invitation (« Clique n'importe où pour entendre la musique ») s'affiche et le premier clic ou la première touche sur le menu lance le thème ; une lecture encore en attente est annulée si l'on clique « Jouer » d'abord. Le bouton « Écouter / Arrêter le thème » reste disponible ; « Jouer » l'arrête, ferme le menu et démarre l'usine : `await Tone.start()` puis l'horloge maître sur un Transport remis à zéro. Chaque bouton est le geste que le navigateur exige pour l'audio.
- **Ni pause ni arrêt** : une fois lancée, l'horloge maître tourne en continu (120 BPM par défaut) ; le joueur construit pendant que l'usine joue.

## 6. Le thème du jeu : « Veilleuse »

La musique du jeu, écoutable dans le menu d'accueil, et à terme **ce que l'usine doit reproduire** : les niveaux seront reconstruits pour la rejouer pièce par pièce.

- **Style** : synthwave 8 bits douce, 100 BPM, 16 mesures en boucle (~38 s). Grille Do – La m – Mi m – Sol (Mi m sans Si, Sol sus2) : toutes les hauteurs restent dans la gamme du jeu, Do majeur pentatonique, pour être reproductibles par l'usine (vérifié par les tests).
- **Structure** : mesures 1-4, intro (nappe, arpège, basse tenue ; charleston dès la 3) ; 5-8, thème A avec batterie et basse en octaves ; 9-12, thème B une octave plus haut ; 13-16, thème A résolu sur Do, roulement de caisse claire.
- **Partition** (`src/core/config/theme.ts`, format dans `src/core/song.ts`) : données pures, une case par double-croche comme les ticks de la simulation. Chaque piste s'écrit mesure par mesure, 16 cases séparées par des espaces : une hauteur (« E5 », « x » pour la batterie) commence une note, « - » la prolonge, « . » est un silence. Arpège, nappe et basse sont générés à partir de la grille d'accords.
- **Voix** (`src/audio/theme-voices.ts`), à la manière d'une console 8 bits :

| Voix | Instrument | Forme du jeu |
| --- | --- | --- |
| `lead` (mélodie) | Onde carrée (pulse 30 %), léger écho en croche pointée | Cercle ● |
| `arp` (arpège) | Onde carrée fine (pulse 12,5 %), en doubles-croches | — (menu seulement) |
| `pad` (nappe) | Onde triangle, attaque lente | — (menu seulement) |
| `bass` (basse) | Onde triangle, octaves en croches | Carré ■ |
| `kick` | MembraneSynth | Hexagone ⬢ |
| `snare` | Bruit blanc court | Losange ◆ |
| `hat` (charleston) | Bruit blanc filtré (passe-haut 7 kHz), très court | Triangle ▲ |

- **Lecture** (`src/audio/theme-player.ts`) : une `Tone.Part` en boucle par piste sur le Transport, à 100 BPM. À l'arrêt, parts et instruments sont libérés et le Transport vidé (`cancel`) et remis à zéro, pour laisser la place à l'horloge de l'usine (120 BPM).
- **Dans l'usine** (`src/audio/audio-engine.ts`) : les mêmes instruments. Le bloc joue chaque note à son temps musical (`PLAY`), une croche, avec la voix de sa forme (une même note d'une même voix une seule fois par tick). Rien d'autre ne joue : c'est l'usine qui fait la musique. **Guide**, coupé par défaut et activé par le bouton du HUD : un second jeu d'instruments, 14 dB plus bas, joue les notes manquantes de chaque `SCORE_MISS`.
- **Robustesse** : la mélodie et la basse sont polyphoniques (`PolySynth`) : dans l'usine, deux notes d'une même forme peuvent tomber au même instant (une voix monophonique lèverait « Start time must be strictly greater than previous start time »). Une erreur audio est signalée dans la console sans arrêter l'affichage, et l'horloge maître avance d'un tick même si son traitement échoue : l'usine ne se fige jamais.

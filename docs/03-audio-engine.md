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
- **Initialisation paresseuse (`initAudio()`)** : Appeler `await Tone.start()` uniquement lors de la première interaction utilisateur (clic sur « Démarrer » ou premier placement sur la grille).
- **Pause / Stop** :
  - `pause()` appelle `Tone.Transport.pause()`.
  - `stop()` appelle `Tone.Transport.stop()`, remet le compteur de ticks à `0`, et relâche tous les instruments pour couper immédiatement toute queue sonore.

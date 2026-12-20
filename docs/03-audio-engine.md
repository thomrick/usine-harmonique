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
Plusieurs collecteurs peuvent jouer sur le même tick (jusqu'à un Accord de 3 notes et deux notes au Niveau 5). La chaîne reste sans effet :

```text
[Voix du Collecteur] ──► [Limiteur (-1 dB)] ──► Destination
```

- **Master Limiter** : `new Tone.Limiter(-1).toDestination()` obligatoire en fin de chaîne : c'est une protection contre la saturation, pas un effet.
- **Aucun effet** : ni réverbération, ni compresseur, ni filtre, ni résonance. La note reçue est jouée telle quelle.

---

## 3. Gestion de la Polyphonie & Anti-Mitraillette
Pour garantir des performances fluides dans le navigateur :
1. **Une seule voix** : un `Tone.PolySynth` de `Tone.Synth` (`maxPolyphony: 8`), oscillateur `triangle`, enveloppe nette (`attack: 0.005, decay: 0.1, sustain: 0.5, release: 0.2`), durée `"8n"`, `-8 dB`. Le `timbre` des particules n'est pas utilisé par l'audio.
2. **Événements sonores** : `COLLECT_SUCCESS` et `COLLECT_FAIL` jouent la note de la particule reçue, ou toutes les notes de l'Accord, à vélocité fixe. Une mauvaise note s'entend donc telle quelle. Tous les autres événements sont silencieux.
3. **Anti-doublement** : si deux collecteurs reçoivent la même note sur le même `tick`, elle n'est déclenchée qu'une seule fois (éviter le doublement de phase).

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
  - `stop()` appelle `Tone.Transport.stop()`, remet le compteur de ticks à `0`, et appelle `.releaseAll()` sur la voix du Collecteur pour couper immédiatement toute queue sonore.

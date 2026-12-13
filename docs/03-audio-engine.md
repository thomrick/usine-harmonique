# 03-audio-engine.md — Moteur Audio & Mixage (Tone.js)

## 1. Principes Directeurs
Le module `src/audio/` traduit les événements déterministes émis par `src/core/` en sons musicaux précis, chaleureux et lisibles.
- **Zéro logique de jeu** : L'audio ne modifie jamais l'état de la simulation. Il ne fait qu'écouter les `GameEvent[]` et lire la configuration musicale du niveau.
- **Horloge Maître Unique** : `Tone.Transport` est la seule horloge rythmique du jeu.
  - Subdivisions : `1 tick = "16n"` (une double-croche).
  - La boucle principale déclenche `core.step(tick)` à l'intérieur du callback de `Tone.Transport.scheduleRepeat(..., "16n")` en utilisant le paramètre `time` fourni par Tone.js (précision *sample-accurate*).

---

## 2. Chaîne de Mixage & Protection (Master Bus)
Un jeu d'automatisation peut déclencher 10 à 20 notes simultanément. Pour éviter la saturation numérique (*clipping*) et garder un son propre :

```text
[Synthés Mélodiques] ──┬──► [Compresseur Doux] ──► [Limiteur (-1 dB)] ──► Destination
[Synthés Percussifs] ──┤
[Bus Réverbération]  ──┘
```

- **Master Limiter** : `new Tone.Limiter(-1).toDestination()` obligatoire en fin de chaîne.
- **Compresseur Glue** : `new Tone.Compressor({ threshold: -18, ratio: 3, attack: 0.01, release: 0.15 })` avant le limiteur pour lisser les pics quand plusieurs machines jouent ensemble.
- **Bus d'Effets Partagé** : Ne jamais créer une réverbération par machine. Créer un bus unique `Tone.Reverb({ decay: 2.5, wet: 0.35 })` vers lequel les événements `COLLECT_SUCCESS` envoient du signal.

---

## 3. Gestion de la Polyphonie & Anti-Mitraillette
Pour garantir des performances fluides dans le navigateur :
1. **PolySynth par Timbre** : Utiliser `Tone.PolySynth` avec une limite stricte (`maxPolyphony: 8` par timbre) plutôt que d'instancier des synthés à la volée.
   - `sine` : `Tone.Synth` avec oscillateur `sine` ou `triangle`, enveloppe douce (`attack: 0.01, decay: 0.2, sustain: 0.1, release: 0.4`).
   - `pluck` : `Tone.Synth` avec oscillateur `sawtooth` filtré (passe-bas) et enveloppe courte et claquante.
   - `perc` : `Tone.MembraneSynth` ou `Tone.MetalSynth` court pour les éléments rythmiques.
2. **Throttling par Tick (Anti-Mitraillette)** :
   - Sur un même `tick`, si plusieurs particules émettent `BLOCKED` simultanément, **ne jouer qu'un seul son étouffé par tick** (bruit filtré très court à faible volume, `-18 dB`).
   - Si deux machines déclenchent exactement la même note et le même timbre sur le même `tick`, ne la déclencher qu'une seule fois (éviter le doublement de phase).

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
- **Son de Dissonance (`COLLECT_FAIL`)** : Jouer la note attendue par le collecteur accompagnée d'un intervalle de seconde mineure (`+1 demi-ton`) avec une enveloppe courte et sèche.

---

## 5. Cycle de Vie Audio (Navigateur)
- **Initialisation paresseuse (`initAudio()`)** : Appeler `await Tone.start()` uniquement lors de la première interaction utilisateur (clic sur « Démarrer » ou premier placement sur la grille).
- **Pause / Stop** :
  - `pause()` appelle `Tone.Transport.pause()`.
  - `stop()` appelle `Tone.Transport.stop()`, remet le compteur de ticks à `0`, et appelle `.releaseAll()` sur tous les `PolySynth` pour couper immédiatement toute queue sonore.

import * as Tone from "tone";

const MAX_POLYPHONY = 8;

/**
 * Voix unique du jeu : le Collecteur joue la note (ou l'Accord) qu'il reçoit,
 * sans effet. Oscillateur triangle et enveloppe nette : la hauteur reste lisible,
 * sans résonance ni réverbération (docs/03-audio-engine.md §3).
 */
export function createCollectorVoice(output: Tone.InputNode): Tone.PolySynth {
  const voice = new Tone.PolySynth({
    voice: Tone.Synth,
    maxPolyphony: MAX_POLYPHONY,
    options: {
      oscillator: { type: "triangle" },
      envelope: { attack: 0.005, decay: 0.1, sustain: 0.5, release: 0.2 },
    },
  });
  voice.volume.value = -8;
  voice.connect(output);
  return voice;
}

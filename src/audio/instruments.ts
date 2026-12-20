import * as Tone from "tone";

/** Nombre de cordes pincées jouables en même temps par instrument (tourniquet). */
const STRINGS = 6;

/** Un instrument du Collecteur : joue une ou plusieurs notes à un instant audio donné. */
export interface Instrument {
  play(notes: readonly Tone.Unit.Frequency[], time: number): void;
  release(): void;
  dispose(): void;
}

/**
 * Corde pincée (synthèse Karplus-Strong, `Tone.PluckSynth`), sans effet.
 * PluckSynth est monophonique : un petit tourniquet de cordes donne la polyphonie.
 */
function pluckedStrings(output: Tone.InputNode, options: Partial<Tone.PluckSynthOptions>, volume: number): Instrument {
  const strings = Array.from({ length: STRINGS }, () => {
    const string = new Tone.PluckSynth(options);
    string.volume.value = volume;
    string.connect(output);
    return string;
  });
  let next = 0;
  return {
    play(notes, time) {
      for (const note of notes) {
        strings[next]?.triggerAttack(note, time);
        next = (next + 1) % STRINGS;
      }
    },
    release() {
      for (const string of strings) string.triggerRelease();
    },
    dispose() {
      for (const string of strings) string.dispose();
    },
  };
}

/** Cercle : note mélodique, type guitare. */
export const createGuitar = (output: Tone.InputNode): Instrument =>
  pluckedStrings(output, { attackNoise: 1.2, dampening: 4200, resonance: 0.93, release: 0.6 }, -4);

/** Carré : note rythmique, type guitare basse, une octave plus bas, corde plus sourde. */
export function createBass(output: Tone.InputNode): Instrument {
  const strings = pluckedStrings(output, { attackNoise: 0.8, dampening: 1400, resonance: 0.9, release: 0.4 }, 0);
  return {
    play: (notes, time) => strings.play(notes.map((n) => Tone.Frequency(n).transpose(-12).toFrequency()), time),
    release: () => strings.release(),
    dispose: () => strings.dispose(),
  };
}

/** Fondamentale du charleston (Hz) : fixe, la note de la particule n'est pas jouée. */
const HI_HAT_PITCH = 300;

/** Triangle : rythmique percussive, type charleston fermé (la hauteur n'est pas jouée). */
export function createHiHat(output: Tone.InputNode): Instrument {
  const hat = new Tone.MetalSynth({
    envelope: { attack: 0.001, decay: 0.08, release: 0.03 },
    harmonicity: 5.1,
    modulationIndex: 32,
    resonance: 4000,
    octaves: 1.5,
  });
  hat.volume.value = -10;
  hat.connect(output);
  return {
    // MetalSynth est un Monophonic : la note vient en premier (note, durée, instant, vélocité).
    play: (_notes, time) => hat.triggerAttackRelease(HI_HAT_PITCH, "32n", time, 0.8),
    release: () => hat.triggerRelease(),
    dispose: () => hat.dispose(),
  };
}

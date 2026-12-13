import * as Tone from "tone";
import type { Timbre } from "../core";

/** Synthés par timbre de particule (docs/01-music-system.md §1). */
export function createTimbreVoices(output: Tone.ToneAudioNode): Record<Timbre, Tone.PolySynth> {
  const sine = new Tone.PolySynth(Tone.Synth, {
    oscillator: { type: "sine" },
    envelope: { attack: 0.005, decay: 0.25, sustain: 0.15, release: 0.4 },
  });
  const pluck = new Tone.PolySynth(Tone.Synth, {
    oscillator: { type: "triangle" },
    envelope: { attack: 0.002, decay: 0.15, sustain: 0, release: 0.1 },
  });
  const perc = new Tone.PolySynth(Tone.MembraneSynth, {
    octaves: 2,
    envelope: { attack: 0.001, decay: 0.2, sustain: 0, release: 0.1 },
  });
  for (const voice of [sine, pluck, perc]) {
    voice.volume.value = -12;
    voice.connect(output);
  }
  return { sine, pluck, perc };
}

/** Cloche douce envoyée dans une réverbération longue (collecte réussie). */
export function createResolveBell(reverb: Tone.Reverb): Tone.PolySynth {
  const bell = new Tone.PolySynth(Tone.FMSynth, {
    harmonicity: 3,
    modulationIndex: 4,
    envelope: { attack: 0.005, decay: 0.8, sustain: 0.1, release: 2 },
  });
  bell.volume.value = -10;
  bell.connect(reverb);
  return bell;
}

/** Synthé âpre pour la dissonance (collecte ratée). */
export function createDissonance(output: Tone.ToneAudioNode): Tone.PolySynth {
  const synth = new Tone.PolySynth(Tone.Synth, {
    oscillator: { type: "sawtooth" },
    envelope: { attack: 0.01, decay: 0.3, sustain: 0, release: 0.2 },
  });
  synth.volume.value = -16;
  synth.connect(output);
  return synth;
}

/** Clic étouffé (bruit filtré passe-bas) pour les blocages. */
export function createMutedClick(output: Tone.ToneAudioNode): Tone.NoiseSynth {
  const filter = new Tone.Filter({ frequency: 700, type: "lowpass" }).connect(output);
  const click = new Tone.NoiseSynth({
    noise: { type: "brown" },
    envelope: { attack: 0.001, decay: 0.05, sustain: 0, release: 0.02 },
  });
  click.volume.value = -14;
  click.connect(filter);
  return click;
}

import * as Tone from "tone";
import type { SplitSide, Timbre } from "../core";

const MAX_POLYPHONY = 8;

/** PolySynth par timbre, polyphonie bornée (docs/03-audio-engine.md §3). */
export function createTimbreVoices(output: Tone.InputNode): Record<Timbre, Tone.PolySynth> {
  const sine = new Tone.PolySynth({
    voice: Tone.Synth,
    maxPolyphony: MAX_POLYPHONY,
    options: {
      oscillator: { type: "sine" },
      envelope: { attack: 0.01, decay: 0.2, sustain: 0.1, release: 0.4 },
    },
  });

  const pluckFilter = new Tone.Filter({ frequency: 1400, type: "lowpass", rolloff: -24 }).connect(output);
  const pluck = new Tone.PolySynth({
    voice: Tone.Synth,
    maxPolyphony: MAX_POLYPHONY,
    options: {
      oscillator: { type: "sawtooth" },
      envelope: { attack: 0.002, decay: 0.12, sustain: 0, release: 0.05 },
    },
  });

  const perc = new Tone.PolySynth({
    voice: Tone.MembraneSynth,
    maxPolyphony: MAX_POLYPHONY,
    options: { octaves: 2, envelope: { attack: 0.001, decay: 0.2, sustain: 0, release: 0.1 } },
  });

  sine.connect(output);
  pluck.connect(pluckFilter);
  perc.connect(output);
  for (const voice of [sine, pluck, perc]) voice.volume.value = -12;
  return { sine, pluck, perc };
}

/** Cloche douce envoyée dans le bus de réverbération partagé (collecte réussie). */
export function createResolveBell(reverb: Tone.InputNode): Tone.PolySynth {
  const bell = new Tone.PolySynth({
    voice: Tone.FMSynth,
    maxPolyphony: MAX_POLYPHONY,
    options: { harmonicity: 3, modulationIndex: 4, envelope: { attack: 0.005, decay: 0.8, sustain: 0.1, release: 1.5 } },
  });
  bell.volume.value = -10;
  bell.connect(reverb);
  return bell;
}

/** Synthé court et sec pour la dissonance (collecte ratée). */
export function createDissonance(output: Tone.InputNode): Tone.PolySynth {
  const synth = new Tone.PolySynth({
    voice: Tone.Synth,
    maxPolyphony: MAX_POLYPHONY,
    options: { oscillator: { type: "sawtooth" }, envelope: { attack: 0.005, decay: 0.15, sustain: 0, release: 0.05 } },
  });
  synth.volume.value = -16;
  synth.connect(output);
  return synth;
}

/** Clic étouffé (bruit filtré passe-bas, -18 dB) pour les blocages. */
export function createMutedClick(output: Tone.InputNode): Tone.NoiseSynth {
  const filter = new Tone.Filter({ frequency: 700, type: "lowpass" }).connect(output);
  const click = new Tone.NoiseSynth({
    noise: { type: "brown" },
    envelope: { attack: 0.001, decay: 0.04, sustain: 0, release: 0.02 },
  });
  click.volume.value = -18;
  click.connect(filter);
  return click;
}

/**
 * Clic percussif du Diviseur (événement SPLIT), un par côté et panoramiqué :
 * la voix de gauche sonne à gauche, celle de droite à droite.
 */
export function createSplitClicks(output: Tone.InputNode): Record<SplitSide, Tone.MembraneSynth> {
  const make = (pan: number): Tone.MembraneSynth => {
    const panner = new Tone.Panner(pan).connect(output);
    const click = new Tone.MembraneSynth({
      pitchDecay: 0.008,
      octaves: 3,
      envelope: { attack: 0.001, decay: 0.05, sustain: 0, release: 0.02 },
    });
    click.volume.value = -20;
    click.connect(panner);
    return click;
  };
  return { LEFT: make(-0.6), RIGHT: make(0.6) };
}

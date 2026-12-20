import * as Tone from "tone";
import type { SongVoice } from "../core";

/** Joue une note (ou un coup de batterie) de `duration` secondes à l'instant audio `time`. */
export type VoicePlayer = (note: string, duration: number, time: number) => void;

export interface ThemeVoices {
  readonly play: Readonly<Record<SongVoice, VoicePlayer>>;
  dispose(): void;
}

/**
 * Instruments 8 bits du thème, à la manière d'une console : deux voix carrées (mélodie, arpège),
 * une triangle (basse), du bruit (caisse claire, charleston). Pour le côté synthwave douce :
 * une nappe triangle, un léger écho sur la mélodie, une grosse caisse ronde.
 */
export function createThemeVoices(volumeDb = 0): ThemeVoices {
  const limiter = new Tone.Limiter(-1).toDestination();
  const master = new Tone.Volume(volumeDb).connect(limiter);

  const echo = new Tone.FeedbackDelay({ delayTime: "8n.", feedback: 0.28, wet: 0.22 }).connect(master);
  // Mélodie et basse polyphoniques : dans l'usine, plusieurs notes d'une même forme peuvent tomber
  // au même instant (deux lignes, un Accord) ; une voix monophonique lèverait une erreur.
  const lead = new Tone.PolySynth(Tone.Synth, {
    oscillator: { type: "pulse", width: 0.3 },
    envelope: { attack: 0.01, decay: 0.15, sustain: 0.55, release: 0.25 },
  }).connect(echo);
  lead.volume.value = -15;

  const arp = new Tone.Synth({
    oscillator: { type: "pulse", width: 0.125 },
    envelope: { attack: 0.002, decay: 0.08, sustain: 0.15, release: 0.05 },
  }).connect(master);
  arp.volume.value = -27;

  const pad = new Tone.PolySynth(Tone.Synth, {
    oscillator: { type: "triangle" },
    envelope: { attack: 0.6, decay: 0.4, sustain: 0.7, release: 1.2 },
  }).connect(master);
  pad.volume.value = -24;

  const bass = new Tone.PolySynth(Tone.Synth, {
    oscillator: { type: "triangle" },
    envelope: { attack: 0.005, decay: 0.2, sustain: 0.8, release: 0.08 },
  }).connect(master);
  bass.volume.value = -5;

  const kick = new Tone.MembraneSynth({ pitchDecay: 0.04, octaves: 6, envelope: { attack: 0.001, decay: 0.28, sustain: 0 } }).connect(master);
  kick.volume.value = -9;

  const snare = new Tone.NoiseSynth({ noise: { type: "white" }, envelope: { attack: 0.001, decay: 0.14, sustain: 0 } }).connect(master);
  snare.volume.value = -19;

  const hatFilter = new Tone.Filter(7000, "highpass").connect(master);
  const hat = new Tone.NoiseSynth({ noise: { type: "white" }, envelope: { attack: 0.001, decay: 0.03, sustain: 0 } }).connect(hatFilter);
  hat.volume.value = -24;

  const nodes: Tone.ToneAudioNode[] = [lead, arp, pad, bass, kick, snare, hat, hatFilter, echo, master, limiter];
  return {
    play: {
      lead: (note, duration, time) => lead.triggerAttackRelease(note, duration, time),
      arp: (note, duration, time) => arp.triggerAttackRelease(note, duration, time),
      pad: (note, duration, time) => pad.triggerAttackRelease(note, duration, time),
      bass: (note, duration, time) => bass.triggerAttackRelease(note, duration * 0.9, time),
      kick: (_note, _duration, time) => kick.triggerAttackRelease("C1", "8n", time),
      snare: (_note, _duration, time) => snare.triggerAttackRelease("16n", time),
      hat: (_note, _duration, time) => hat.triggerAttackRelease("32n", time),
    },
    dispose: () => {
      for (const node of nodes) node.dispose();
    },
  };
}

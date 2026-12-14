import * as Tone from "tone";
import { tokenNotes, type MusicNoteToken, type ScaleDefinition } from "../core";

/**
 * Degré + octave → note MIDI (docs/03-audio-engine.md §4).
 * Un degré au-delà de la gamme se replie à l'octave suivante.
 */
export function degreeToMidi(degree: number, octaveOffset: number, scale: ScaleDefinition): number {
  const size = scale.intervals.length;
  const wrapped = ((degree % size) + size) % size;
  const interval = scale.intervals[wrapped] ?? 0;
  const rootMidi = Tone.Frequency(scale.root).toMidi();
  return rootMidi + interval + (Math.floor(degree / size) + octaveOffset) * 12;
}

export const midiToNote = (midi: number): Tone.Unit.Note => Tone.Frequency(midi, "midi").toNote();

/** Note d'un index absolu (degré + octave × taille de la gamme). */
export const indexToNote = (index: number, scale: ScaleDefinition): Tone.Unit.Note =>
  midiToNote(degreeToMidi(index, 0, scale));

/** Vélocité relative d'une particule : `1 − 0,15 × echo` (docs/04 §Boucleur), jamais négative. */
export const echoVelocity = (token: MusicNoteToken): number => Math.max(0, 1 - 0.15 * (token.echo ?? 0));

/** Notes d'une particule (plusieurs si c'est un Accord : ses index absolus). */
export function tokenToNotes(token: MusicNoteToken, scale: ScaleDefinition): Tone.Unit.Note[] {
  return tokenNotes(token, scale.intervals.length).map((index) => indexToNote(index, scale));
}

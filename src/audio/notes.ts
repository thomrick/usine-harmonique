import * as Tone from "tone";
import type { MusicNoteToken, ScaleDefinition } from "../core";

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

/** Notes d'une particule (plusieurs si c'est un accord fusionné). */
export function tokenToNotes(token: MusicNoteToken, scale: ScaleDefinition): Tone.Unit.Note[] {
  const degrees = token.chordDegrees ?? [token.degree];
  return degrees.map((degree) => midiToNote(degreeToMidi(degree, token.octaveOffset, scale)));
}

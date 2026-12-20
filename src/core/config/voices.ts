import { midiName, noteMidi, type SongVoice } from "../song";
import type { Shape } from "../types";
import type { ScaleDefinition } from "./scales";

/** Instrument d'une forme : la voix du thème qu'elle joue, et le registre de ses notes. */
export interface ShapeVoice {
  readonly voice: SongVoice;
  readonly label: string;
  /** Note jouée par l'index absolu 0 (la tonique) ; null : percussion, la hauteur n'est pas jouée. */
  readonly register: string | null;
}

/** Chaque forme joue une voix du thème « Veilleuse » (src/core/config/theme.ts). */
export const SHAPE_VOICES: Readonly<Record<Shape, ShapeVoice>> = {
  circle: { voice: "lead", label: "Mélodie", register: "C5" },
  square: { voice: "bass", label: "Basse", register: "C2" },
  triangle: { voice: "hat", label: "Charleston", register: null },
  diamond: { voice: "snare", label: "Caisse claire", register: null },
  hexagon: { voice: "kick", label: "Grosse caisse", register: null },
};

export const isPitched = (shape: Shape): boolean => SHAPE_VOICES[shape].register !== null;

const registerMidi = (shape: Shape): number | null => {
  const register = SHAPE_VOICES[shape].register;
  return register === null ? null : noteMidi(register);
};

/** Hauteur jouée (« E5 ») par une note de forme `shape` et d'index absolu `index` ; null pour une percussion. */
export function shapeNote(shape: Shape, index: number, scale: ScaleDefinition): string | null {
  const base = registerMidi(shape);
  if (base === null) return null;
  const size = scale.intervals.length;
  const degree = ((index % size) + size) % size;
  const octave = Math.floor(index / size);
  return midiName(base + (scale.intervals[degree] ?? 0) + octave * 12);
}

/**
 * Index absolu d'une hauteur de partition (« E5 ») pour la forme `shape` ; null pour une percussion.
 * Une hauteur hors de la gamme est une erreur de partition : exception explicite.
 */
export function shapeIndex(shape: Shape, note: string, scale: ScaleDefinition): number | null {
  const base = registerMidi(shape);
  if (base === null) return null;
  const midi = noteMidi(note);
  if (midi === null) throw new Error(`Hauteur illisible : « ${note} »`);
  const semitones = midi - base;
  const octave = Math.floor(semitones / 12);
  const degree = scale.intervals.indexOf(semitones - octave * 12);
  if (degree === -1) throw new Error(`« ${note} » n'est pas dans la gamme ${scale.name}`);
  return degree + octave * scale.intervals.length;
}

/** Nom français d'une note (« Mi », « Do grave », « Do aigu ») ; null pour une percussion. */
export function noteLabel(shape: Shape, index: number, scale: ScaleDefinition): string | null {
  if (!isPitched(shape)) return null;
  const size = scale.intervals.length;
  const name = scale.noteNames[((index % size) + size) % size] ?? "?";
  const octave = Math.floor(index / size);
  return octave < 0 ? `${name} grave` : octave > 0 ? `${name} aigu` : name;
}

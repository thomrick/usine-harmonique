import { midiName, noteMidi, type SongVoice } from "../song";
import type { Resource, Shape } from "../types";
import type { ScaleDefinition } from "./scales";

/** Instrument d'une forme : la voix du thème qu'elle joue, et le registre de ses notes. */
export interface ShapeVoice {
  readonly voice: SongVoice;
  /** Note jouée par l'index absolu 0 (la tonique) ; null : percussion, la hauteur n'est pas jouée. */
  readonly register: string | null;
}

/** Chaque forme joue une voix du thème « Veilleuse » (src/core/config/theme.ts). */
export const SHAPE_VOICES: Readonly<Record<Shape, ShapeVoice>> = {
  circle: { voice: "lead", register: "C5" },
  square: { voice: "bass", register: "C2" },
  triangle: { voice: "hat", register: null },
  diamond: { voice: "snare", register: null },
  hexagon: { voice: "kick", register: null },
};

/** La ressource a-t-elle une hauteur ? (Ni les percussions, ni une Mesure.) */
export const isPitched = (shape: Resource): boolean => shape !== "bar" && SHAPE_VOICES[shape].register !== null;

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

import type { LevelDefinition } from "../core";

const PITCH_CLASS: Readonly<Record<string, number>> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** Octave scientifique d'une note (index absolu) de la gamme, ex : Do5 en Fa Majeur (F3). */
function octaveOf(index: number, level: LevelDefinition): number | null {
  const match = /^([A-G])([#b]?)(-?\d+)$/.exec(level.scale.root);
  if (!match) return null;
  const [, letter = "C", accidental = "", octave = "4"] = match;
  const rootPc = (PITCH_CLASS[letter] ?? 0) + (accidental === "#" ? 1 : accidental === "b" ? -1 : 0);
  const size = level.scale.intervals.length;
  const degree = ((index % size) + size) % size;
  const semitones = (level.scale.intervals[degree] ?? 0) + 12 * Math.floor(index / size);
  return Number(octave) + Math.floor((rootPc + semitones) / 12);
}

/** Le niveau mélange-t-il plusieurs octaves (Sources ou Collecteurs hors de l'octave de base) ? */
function usesOctaves(level: LevelDefinition): boolean {
  const size = level.scale.intervals.length;
  const notes = level.collectors.flatMap((c) => c.expectedChord ?? c.acceptedNotes ?? [c.expectedNote]);
  return level.sources.some((s) => (s.octaveOffset ?? 0) !== 0) || notes.some((n) => n < 0 || n >= size);
}

/**
 * Nom affiché d'une note (index absolu) : « Mi », ou « Sol4 » quand le niveau mélange
 * plusieurs octaves (Niveau 5 : Fa3 en basse, Fa4 en mélodie).
 */
export function noteLabel(index: number, level: LevelDefinition): string {
  const size = level.scale.intervals.length;
  const name = level.scale.noteNames[((index % size) + size) % size] ?? "?";
  const octave = usesOctaves(level) ? octaveOf(index, level) : null;
  return octave === null ? name : `${name}${octave}`;
}

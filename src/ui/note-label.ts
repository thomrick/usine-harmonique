import type { ScaleDefinition } from "../core";

/**
 * Nom affiché d'une note (index absolu) : « Do » dans l'octave de base,
 * suivi d'un « + » ou d'un « − » par octave au-dessus ou au-dessous.
 */
export function noteLabel(index: number, scale: ScaleDefinition): string {
  const size = scale.intervals.length;
  const name = scale.noteNames[((index % size) + size) % size] ?? "?";
  const octave = Math.floor(index / size);
  return octave === 0 ? name : `${name}${(octave > 0 ? "+" : "−").repeat(Math.abs(octave))}`;
}

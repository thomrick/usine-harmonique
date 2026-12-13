import type { MusicNoteToken, ScaleDefinition } from "../core";

/** Traduit un degré de gamme en note MIDI (verrouillage harmonique). */
export function degreeToMidi(degree: number, octaveOffset: number, scale: ScaleDefinition): number {
  const interval = scale.intervals[degree];
  if (interval === undefined) {
    throw new RangeError(`Degré ${degree} hors de la gamme ${scale.name}`);
  }
  return scale.rootMidi + interval + 12 * octaveOffset;
}

/** Notes MIDI d'une particule (plusieurs si c'est un accord fusionné). */
export function tokenToMidi(token: MusicNoteToken, scale: ScaleDefinition): number[] {
  const degrees = token.chordDegrees ?? [token.degree];
  return degrees.map((degree) => degreeToMidi(degree, token.octaveOffset, scale));
}

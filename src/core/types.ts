/**
 * Forme d'une particule, qui fixe son instrument (docs/01-music-system.md) :
 * cercle = note mélodique (guitare), carré = note rythmique (basse), triangle = charleston.
 */
export type Shape = "circle" | "square" | "triangle";

export const SHAPES: readonly Shape[] = ["circle", "square", "triangle"];

/** Octave relative à la tonique de la gamme. */
export type Octave = -1 | 0 | 1;

/** Particule sonore circulant sur les tapis — voir docs/01-music-system.md. */
export interface MusicNoteToken {
  id: string;
  degree: number;      // 0 à 4 (index dans la gamme)
  octaveOffset: Octave;
  shape: Shape;
  /** Présent si la particule est un Accord : index absolus triés ; degree / octaveOffset = note la plus grave. */
  chordDegrees?: number[];
  /** Nombre de passages déjà effectués dans un Boucleur (0 si absent). */
  echo?: number;
}

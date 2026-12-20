/**
 * Forme d'une particule, qui fixe son instrument (voir config/voices.ts) : cercle = mélodie,
 * carré = basse, triangle = charleston, losange = caisse claire, hexagone = grosse caisse.
 */
export type Shape = "circle" | "square" | "triangle" | "diamond" | "hexagon";

export const SHAPES: readonly Shape[] = ["circle", "square", "triangle", "diamond", "hexagon"];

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
  /**
   * Tick où le bloc central joue la particule : son temps musical, fixé à l'extraction
   * (extraction + latence de la carte). Absent : jouée dès sa livraison (cartes sans latence).
   */
  playAt?: number;
}

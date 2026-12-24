/**
 * Forme d'une Note, qui fixe son instrument (voir config/voices.ts) : cercle = mélodie,
 * carré = basse, triangle = charleston, losange = caisse claire, hexagone = grosse caisse.
 */
export type Shape = "circle" | "square" | "triangle" | "diamond" | "hexagon";

export const SHAPES: readonly Shape[] = ["circle", "square", "triangle", "diamond", "hexagon"];

/** Ce qu'un gisement donne : des Notes d'une forme, ou des Mesures vierges. */
export type Resource = Shape | "bar";

/** Octave relative à la tonique de la gamme. */
export type Octave = -1 | 0 | 1;

/** Note : particule sonore circulant sur les tapis — voir docs/01-music-system.md. */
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

/** Cases d'une Mesure : 8 croches. */
export const BAR_SLOTS = 8;

/**
 * Mesure : une bande de papier de 8 cases (une par croche), vierge à l'extraction, que l'Imprimeur
 * imprime une seule fois et que le Récepteur joue de la première case à la dernière.
 */
export interface BarToken {
  id: string;
  /** Notes imprimées, une par case (null : silence). */
  readonly slots: readonly (MusicNoteToken | null)[];
  /** Passée dans un Imprimeur, avec ou sans Notes : aucun autre ne l'accepte plus. */
  readonly printed: boolean;
  echo?: number;
}

/** Tout ce qui circule sur les tapis. */
export type ItemToken = MusicNoteToken | BarToken;

export const isBar = (token: ItemToken): token is BarToken => "slots" in token;

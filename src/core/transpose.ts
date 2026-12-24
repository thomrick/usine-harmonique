import type { MusicNoteToken } from "./types";

/**
 * +1 degré dans la gamme. Au-delà du dernier degré : octave supérieure (degree 0).
 * À l'octave maximale, la note reste inchangée — voir docs/02-mvp-specs.md §5.3.
 */
export function transposeUp(token: MusicNoteToken, scaleLength: number): MusicNoteToken {
  if (token.degree + 1 < scaleLength) return { ...token, degree: token.degree + 1 };
  if (token.octaveOffset === 1) return { ...token };
  return { ...token, degree: 0, octaveOffset: token.octaveOffset === -1 ? 0 : 1 };
}

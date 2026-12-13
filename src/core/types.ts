/** Timbre d'une particule (Forme visuelle) — voir docs/01-music-system.md. */
export type Timbre = 'sine' | 'pluck' | 'perc';

/** Particule sonore circulant sur les tapis — voir docs/01-music-system.md. */
export interface MusicNoteToken {
  id: string;
  degree: number;      // 0 à 4 (index dans la gamme du niveau)
  octaveOffset: -1 | 0 | 1;
  timbre: Timbre;
  chordDegrees?: number[]; // Présent si la particule est un accord fusionné
}

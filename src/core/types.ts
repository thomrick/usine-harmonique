/** Timbre d'une particule (Forme visuelle) — voir docs/01-music-system.md. */
export type Timbre = 'sine' | 'pluck' | 'perc';

/** Particule sonore circulant sur les tapis — voir docs/01-music-system.md. */
export interface MusicNoteToken {
  id: string;
  degree: number;      // 0 à 4 (index dans la gamme du niveau)
  octaveOffset: -1 | 0 | 1;
  timbre: Timbre;
  /** Présent si la particule est un Accord : index absolus triés ; degree / octaveOffset = note la plus grave. */
  chordDegrees?: number[];
  /** Nombre de passages déjà effectués dans un Boucleur (0 si absent) : compteur et vélocité audio. */
  echo?: number;
}

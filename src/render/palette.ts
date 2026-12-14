/** Couleur = degré de la gamme (docs/01-music-system.md §1). Do bleu, Mi jaune (Niveau 1). */
export const DEGREE_COLORS: readonly number[] = [0x60a5fa, 0x4ade80, 0xfacc15, 0xfb923c, 0xf472b6];

export const degreeColor = (degree: number): number => DEGREE_COLORS[degree] ?? 0xffffff;

/** Couleur d'une note donnée en index absolu (la couleur suit le degré, quelle que soit l'octave). */
export const noteColor = (index: number, scaleLength: number): number =>
  degreeColor(((index % scaleLength) + scaleLength) % scaleLength);

export const COLORS = {
  background: 0x0f172a,
  cell: 0x16213a,
  cellBorder: 0x1e2a44,
  beatGlow: 0x7dd3fc,
  belt: 0x2b3a55,
  beltArrow: 0x7c8db0,
  transposer: 0x2e2a6b,
  transposerAccent: 0xa78bfa,
  splitter: 0x123b3a,
  splitterAccent: 0x2dd4bf,
  merger: 0x2a3446,
  mergerAccent: 0xcbd5e1,
  looper: 0x3a2a12,
  looperAccent: 0xfbbf24,
  source: 0x1e293b,
  collector: 0x1e293b,
  text: 0xe2e8f0,
  fail: 0xef4444,
  blocked: 0xf97316,
  preview: 0xffffff,
} as const;

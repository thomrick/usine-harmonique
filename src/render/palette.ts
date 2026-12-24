/** Couleur = degré de la gamme (docs/01-music-system.md §1). Do bleu, Mi jaune (Niveau 1). */
export const DEGREE_COLORS: readonly number[] = [0x60a5fa, 0x4ade80, 0xfacc15, 0xfb923c, 0xf472b6];

export const degreeColor = (degree: number): number => DEGREE_COLORS[degree] ?? 0xffffff;

/** Couleur d'une note donnée en index absolu (la couleur suit le degré, quelle que soit l'octave). */
export const noteColor = (index: number, scaleLength: number): number =>
  degreeColor(((index % scaleLength) + scaleLength) % scaleLength);

/** Teinte des gisements, par forme (fond de case et motif). */
export const DEPOSIT_COLORS = {
  circle: 0x3b82f6,
  square: 0xf59e0b,
  triangle: 0xe879f9,
  diamond: 0xf472b6,
  hexagon: 0xa3e635,
  bar: 0xf1f5f9,
} as const;

/** Couleur d'une ressource : sa note pour une mélodie ou une basse, sa forme pour une percussion ou une Mesure. */
export const tokenColor = (shape: keyof typeof DEPOSIT_COLORS, degree: number, pitched: boolean): number =>
  pitched ? degreeColor(degree) : DEPOSIT_COLORS[shape];

export const COLORS = {
  background: 0x0f172a,
  cell: 0x16213a,
  cellBorder: 0x1e2a44,
  gridLine: 0x1b2742,
  hub: 0x1e293b,
  hubBorder: 0x7dd3fc,
  slotOpen: 0x7dd3fc,
  slotLocked: 0x334155,
  collectorAccent: 0x7dd3fc,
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
  printer: 0x3b1d3a,
  printerAccent: 0xff9ad5,
  printerSlot: 0x1a1024,
  assembler: 0x16331f,
  /** Aussi l'attache des Mesures d'une Portée. */
  assemblerAccent: 0x86efac,
  /** Papier et encre d'une Mesure. */
  bar: 0xf1f5f9,
  barLine: 0x334155,
  barSlot: 0xcbd5e1,
  cursor: 0xef4444,
  source: 0x1e293b,
  collector: 0x1e293b,
  text: 0xe2e8f0,
  fail: 0xef4444,
  blocked: 0xf97316,
  preview: 0xffffff,
} as const;

/** Couleur PixiJS en couleur CSS. */
export const toCssColor = (color: number): string => `#${color.toString(16).padStart(6, "0")}`;

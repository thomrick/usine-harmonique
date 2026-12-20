import { parseBars, repeatBars, REST_BAR, STEPS_PER_BAR, type Song, type SongNote, type SongVoice } from "../song";

/**
 * Thème du jeu, « Veilleuse » : synthwave 8 bits douce, 16 mesures en boucle à 100 BPM.
 * Toutes les hauteurs restent dans la gamme du jeu (Do majeur pentatonique : Do Ré Mi Sol La),
 * pour que l'usine puisse un jour la rejouer. Grille : Do – La m – Mi m – Sol, accords sans tierce
 * hors gamme (Mi m sans Si, Sol sus2).
 *
 * Mesures 1-4 : intro (nappe, arpège, basse tenue ; charleston à partir de la 3) ;
 * 5-8 : thème A ; 9-12 : thème B, plus haut ; 13-16 : thème A, résolu sur Do, roulement de caisse claire.
 */

interface Chord {
  /** Fondamentale grave de la basse (octave 2). */
  readonly root: string;
  /** Quatre notes de l'arpège, de bas en haut. */
  readonly arp: readonly [string, string, string, string];
  /** Nappe : trois notes tenues. */
  readonly pad: readonly [string, string, string];
}

const C: Chord = { root: "C2", arp: ["C4", "E4", "G4", "C5"], pad: ["E3", "G3", "C4"] };
const AM: Chord = { root: "A1", arp: ["A3", "C4", "E4", "A4"], pad: ["E3", "A3", "C4"] };
const EM: Chord = { root: "E2", arp: ["E4", "G4", "D5", "E5"], pad: ["E3", "G3", "D4"] };
const G: Chord = { root: "G1", arp: ["G3", "A3", "D4", "G4"], pad: ["D3", "G3", "A3"] };

/** Une grille de quatre mesures, jouée quatre fois. */
const PROGRESSION: readonly Chord[] = repeatBars([C, AM, EM, G], 4);

const BARS = 16;

const octaveUp = (note: string): string => note.replace(/(-?\d)$/, (o) => String(Number(o) + 1));

/** Arpège en doubles-croches, montant, sur toute la grille. */
const arp = (): SongNote[] =>
  parseBars(PROGRESSION.map((chord) => Array.from({ length: 16 }, (_, i) => chord.arp[i % 4]).join(" ")));

/** Nappe : l'accord tenu sur toute la mesure. */
const pad = (): SongNote[] =>
  PROGRESSION.flatMap((chord, b) => chord.pad.map((note) => ({ step: b * 16, note, length: 16 })));

/** Basse : rondes pendant l'intro, puis octaves en croches (la basse « qui pulse » de la synthwave). */
const bass = (): SongNote[] =>
  parseBars(
    PROGRESSION.map((chord, b) => {
      if (b < 4) return `${chord.root} ${Array.from({ length: 15 }, () => "-").join(" ")}`;
      const up = octaveUp(chord.root);
      return [chord.root, ".", up, ".", chord.root, ".", up, ".", chord.root, ".", up, ".", chord.root, ".", up, "."].join(" ");
    }),
  );

const THEME_A = [
  "E5 - - - D5 - C5 - D5 - E5 - G5 - - -",
  "A5 - - - G5 - E5 - - - D5 - C5 - - -",
  "D5 - E5 - G5 - - - E5 - D5 - - - . .",
  "D5 - - - - - . . C5 - D5 - E5 - G5 -",
];
const THEME_B = [
  "A5 - - - G5 - - - E5 - G5 - A5 - C6 -",
  "C6 - - - A5 - G5 - A5 - - - E5 - - -",
  "G5 - - - E5 - D5 - E5 - G5 - - - . .",
  "A5 - - - - - - - G5 - - - D5 - . .",
];
const THEME_A_END = [...THEME_A.slice(0, 3), "D5 - - - E5 - - - C5 - - - - - - -"];

export const KICK = "x . . . . . . . x . x . . . . .";
export const SNARE = ". . . . x . . . . . . . x . . .";
const SNARE_FILL = ". . . . x . . . . . . . x x x x";
export const HAT = "x . x . x . x . x . x . x . x .";

/** Fondamentales de la grille Do – La m – Mi m – Sol, une par mesure (registre de la basse). */
export const CHORD_ROOTS: readonly string[] = [C, AM, EM, G].map((chord) => chord.root);

export const THEME: Song = {
  title: "Veilleuse",
  bpm: 100,
  bars: BARS,
  tracks: [
    { voice: "lead", notes: parseBars([...repeatBars([REST_BAR], 4), ...THEME_A, ...THEME_B, ...THEME_A_END]) },
    { voice: "arp", notes: arp() },
    { voice: "pad", notes: pad() },
    { voice: "bass", notes: bass() },
    { voice: "kick", notes: parseBars([...repeatBars([REST_BAR], 4), ...repeatBars([KICK], 12)]) },
    { voice: "snare", notes: parseBars([...repeatBars([REST_BAR], 4), ...repeatBars([SNARE], 11), SNARE_FILL]) },
    { voice: "hat", notes: parseBars([...repeatBars([REST_BAR], 2), ...repeatBars([HAT], 14)]) },
  ],
};

/** Boucle que l'usine reproduit : le thème A, mesures 5 à 8 (batterie, basse et mélodie au complet). */
export const THEME_LOOP = { firstBar: 4, bars: 4 } as const;

/** Notes d'une voix du thème sur la boucle de l'usine, recalées sur le début de la boucle. */
export function themeLoop(voice: SongVoice): SongNote[] {
  const from = THEME_LOOP.firstBar * STEPS_PER_BAR;
  const to = from + THEME_LOOP.bars * STEPS_PER_BAR;
  const notes = THEME.tracks.find((t) => t.voice === voice)?.notes ?? [];
  return notes.filter((n) => n.step >= from && n.step < to).map((n) => ({ ...n, step: n.step - from }));
}


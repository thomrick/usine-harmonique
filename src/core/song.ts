/**
 * Partition d'un morceau, en données pures : une case par double-croche, comme les ticks
 * de la simulation (16 cases = 1 mesure de 4 temps). C'est la musique que l'usine apprendra
 * à reproduire.
 */

/** Cases par mesure : 16 doubles-croches. */
export const STEPS_PER_BAR = 16;

/** Voix d'un morceau. Mélodie, basse et charleston correspondent aux formes cercle, carré, triangle. */
export type SongVoice = "lead" | "arp" | "pad" | "bass" | "kick" | "snare" | "hat";

/** Une note : départ (en cases depuis le début du morceau), hauteur (« E5 » ; « x » pour un coup de batterie), durée en cases. */
export interface SongNote {
  readonly step: number;
  readonly note: string;
  readonly length: number;
}

export interface SongTrack {
  readonly voice: SongVoice;
  readonly notes: readonly SongNote[];
}

export interface Song {
  readonly title: string;
  readonly bpm: number;
  readonly bars: number;
  readonly tracks: readonly SongTrack[];
}

/**
 * Lit une piste écrite mesure par mesure : 16 cases par mesure, séparées par des espaces.
 * Une hauteur (« E5 », « x ») commence une note, « - » prolonge la précédente, « . » est un silence.
 * Une mesure mal formée est une erreur de partition : elle lève une exception explicite.
 */
export function parseBars(bars: readonly string[]): SongNote[] {
  const notes: { step: number; note: string; length: number }[] = [];
  let current: { length: number } | null = null;
  bars.forEach((bar, b) => {
    const cells = bar.trim().split(/\s+/);
    if (cells.length !== STEPS_PER_BAR) {
      throw new Error(`Mesure ${b + 1} : ${cells.length} cases au lieu de ${STEPS_PER_BAR} (« ${bar} »)`);
    }
    cells.forEach((cell, i) => {
      const step = b * STEPS_PER_BAR + i;
      if (cell === "-") {
        if (!current) throw new Error(`Mesure ${b + 1}, case ${i + 1} : « - » sans note à prolonger`);
        current.length += 1;
      } else if (cell === ".") {
        current = null;
      } else {
        const note = { step, note: cell, length: 1 };
        notes.push(note);
        current = note;
      }
    });
  });
  return notes;
}

/** Une mesure de silence. */
export const REST_BAR = Array.from({ length: STEPS_PER_BAR }, () => ".").join(" ");

/** Répète une liste de mesures (ou d'accords). */
export const repeatBars = <T>(bars: readonly T[], times: number): T[] => Array.from({ length: times }, () => [...bars]).flat();

/** Durée totale d'un morceau, en cases. */
export const songSteps = (song: Song): number => song.bars * STEPS_PER_BAR;

/** Classe de hauteur d'une note (« E5 » → 4 demi-tons au-dessus de Do), ou null pour un coup de batterie. */
export function pitchClass(note: string): number | null {
  const match = /^([A-G])(#|b)?(-?\d)$/.exec(note);
  if (!match) return null;
  const base: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const accidental = match[2] === "#" ? 1 : match[2] === "b" ? -1 : 0;
  return ((base[match[1] ?? "C"] ?? 0) + accidental + 12) % 12;
}

const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

/** Note MIDI d'une hauteur (« C4 » → 60), ou null pour un coup de batterie. */
export function noteMidi(note: string): number | null {
  const pc = pitchClass(note);
  const octave = /(-?\d)$/.exec(note)?.[1];
  return pc === null || octave === undefined ? null : (Number(octave) + 1) * 12 + pc;
}

/** Hauteur d'une note MIDI (60 → « C4 »), en dièses. */
export const midiName = (midi: number): string => `${NOTE_NAMES[((midi % 12) + 12) % 12] ?? "C"}${Math.floor(midi / 12) - 1}`;

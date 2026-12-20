import { parseBars, STEPS_PER_BAR, type SongNote } from "../song";
import type { Shape } from "../types";
import type { ScaleDefinition } from "./scales";
import { shapeIndex } from "./voices";

/** Une voix de la partition d'un niveau : les notes qu'une forme doit jouer (départs seulement). */
export interface ScoreTrack {
  readonly shape: Shape;
  /** Notes de la boucle, en cases depuis son début ; la durée n'est pas jugée. */
  readonly notes: readonly SongNote[];
}

/**
 * Partition d'un niveau : une boucle de `bars` mesures, calée sur le tick 0, que le bloc central
 * doit entendre jouée juste pendant `goalBars` mesures d'affilée. Seules les formes de la
 * partition sont jugées : les autres jouent, sans effet.
 */
export interface LevelScore {
  readonly bars: number;
  readonly tracks: readonly ScoreTrack[];
  readonly goalBars: number;
}

/** Une note attendue : une forme et son index absolu (null pour une percussion). */
export interface ScoreNote {
  readonly shape: Shape;
  readonly index: number | null;
}

/** Mesures justes d'affilée pour terminer un niveau. */
export const GOAL_BARS = 4;

/** Voix écrite mesure par mesure (format de src/core/song.ts). */
export const track = (shape: Shape, bars: readonly string[]): ScoreTrack => ({ shape, notes: parseBars(bars) });

/** Clé d'une note, pour comparer ce qui est joué à ce qui est attendu. */
export const scoreKey = (note: ScoreNote): string => `${note.shape}:${note.index ?? "x"}`;

/** Durée de la boucle, en ticks. */
export const loopTicks = (score: LevelScore): number => score.bars * STEPS_PER_BAR;

const cache = new WeakMap<LevelScore, readonly (readonly ScoreNote[])[]>();

/** Notes attendues à chaque case de la boucle (calcul mis en cache). */
export function expectedSteps(score: LevelScore, scale: ScaleDefinition): readonly (readonly ScoreNote[])[] {
  const cached = cache.get(score);
  if (cached) return cached;
  const steps: ScoreNote[][] = Array.from({ length: loopTicks(score) }, () => []);
  for (const { shape, notes } of score.tracks) {
    for (const note of notes) {
      steps[note.step % steps.length]?.push({ shape, index: shapeIndex(shape, note.note, scale) });
    }
  }
  cache.set(score, steps);
  return steps;
}

/** Notes attendues au tick `tick` (la boucle se répète depuis le tick 0). */
export const expectedAt = (score: LevelScore, scale: ScaleDefinition, tick: number): readonly ScoreNote[] =>
  expectedSteps(score, scale)[tick % loopTicks(score)] ?? [];

/** Cases de la boucle où la partition attend la note `note` (pour programmer une Porte). */
export function stepsOf(score: LevelScore, scale: ScaleDefinition, note: ScoreNote): number[] {
  const key = scoreKey(note);
  return expectedSteps(score, scale).flatMap((notes, step) => (notes.some((n) => scoreKey(n) === key) ? [step] : []));
}

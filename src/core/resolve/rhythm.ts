import type { RhythmStep } from "../config/levels";
import { SOURCE_INTERVAL } from "../config/timing";
import type { GameEvent } from "../events";
import type { Shape } from "../types";
import { currentLevel, type World } from "../world";
import { advanceLevel } from "./carriers";

/** Durée d'un temps, en ticks : une noire. */
export const RHYTHM_BEAT = SOURCE_INTERVAL;

/** Temps auquel appartient un tick, compté depuis le début de la partie (le temps 0 ouvre la mesure). */
export const beatOf = (tick: number): number => Math.floor(tick / RHYTHM_BEAT);

/** Pas du motif attendu sur un temps : le motif est calé sur la mesure (le pas 0 tombe sur le temps 1). */
export const expectedStep = (pattern: readonly RhythmStep[], beat: number): RhythmStep =>
  pattern[beat % pattern.length] ?? [];

/** Les formes livrées sont-elles exactement celles du pas (chaque forme autant de fois) ? */
export function sameShapes(delivered: readonly Shape[], step: RhythmStep): boolean {
  if (delivered.length !== step.length) return false;
  const left = [...step];
  return delivered.every((shape) => {
    const index = left.indexOf(shape);
    if (index === -1) return false;
    left.splice(index, 1);
    return true;
  });
}

/** La série est cassée : la progression repart de zéro. */
function breakStreak(world: World, levelId: string, target: number, events: GameEvent[]): void {
  world.rhythm.lastBeat = null;
  if (world.progress === 0) return;
  world.progress = 0;
  events.push({ type: "GOAL_PROGRESS", levelId, progress: 0, target });
}

/**
 * Étape finale d'un tick, pour une demande de motif : juge ensemble les livraisons du tick.
 * - Seules comptent les formes du motif : les autres sont livrées et jouent, sans effet sur la série.
 * - Un temps réussi livre, en un seul tick, exactement les formes du pas attendu sur ce temps de la mesure,
 *   et suit directement le temps réussi précédent.
 * - Un temps faux, manqué ou livré en deux fois casse la série ; s'il livre le bon pas, une nouvelle série
 *   commence à 1.
 * - Après un chargement (`lastBeat` null), la série sauvegardée reprend si le temps suivant est juste.
 */
export function rhythmStep(world: World, tick: number, events: GameEvent[]): void {
  const delivered = world.rhythm.delivered;
  world.rhythm.delivered = [];
  const level = currentLevel(world);
  if (level?.pattern === undefined) return;
  const vocabulary = new Set(level.pattern.flat());
  const relevant = delivered.filter((shape) => vocabulary.has(shape));
  const beat = beatOf(tick);
  const last = world.rhythm.lastBeat;

  if (relevant.length === 0) {
    if (last !== null && beat > last + 1) breakStreak(world, level.id, level.target, events);
    return;
  }
  const continues = last === null || beat === last + 1;
  const matches = sameShapes(relevant, expectedStep(level.pattern, beat));
  if (!continues || !matches) breakStreak(world, level.id, level.target, events);
  if (!matches) return;
  world.rhythm.lastBeat = beat;
  advanceLevel(world, level, events);
}

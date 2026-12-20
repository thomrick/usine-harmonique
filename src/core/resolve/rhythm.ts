import type { RhythmStep } from "../config/levels";
import { SOURCE_INTERVAL } from "../config/timing";
import type { GameEvent } from "../events";
import type { Shape } from "../types";
import { currentLevel, type World } from "../world";
import { advanceLevel } from "./carriers";

/** Écart, en ticks, entre deux temps d'un motif : une noire. */
export const RHYTHM_BEAT = SOURCE_INTERVAL;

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
  world.rhythm.lastStepTick = null;
  if (world.progress === 0) return;
  world.progress = 0;
  events.push({ type: "GOAL_PROGRESS", levelId, progress: 0, target });
}

/**
 * Étape finale d'un tick, pour une demande de motif : juge ensemble les livraisons du tick.
 * - Un temps réussi arrive une noire après le précédent et livre exactement les formes du pas attendu.
 * - Un temps faux, en avance ou manqué casse la série ; s'il livre le premier pas, une nouvelle série commence.
 * - Après un chargement (`lastStepTick` null), la série sauvegardée reprend au pas où elle s'était arrêtée.
 */
export function rhythmStep(world: World, tick: number, events: GameEvent[]): void {
  const delivered = world.rhythm.delivered;
  world.rhythm.delivered = [];
  const level = currentLevel(world);
  if (level?.pattern === undefined) return;
  const { pattern } = level;
  const last = world.rhythm.lastStepTick;

  if (delivered.length === 0) {
    if (last !== null && tick - last > RHYTHM_BEAT) breakStreak(world, level.id, level.target, events);
    return;
  }
  const onTime = last === null || tick - last === RHYTHM_BEAT;
  const expected = pattern[(onTime ? world.progress : 0) % pattern.length] ?? [];
  if (onTime && sameShapes(delivered, expected)) {
    world.rhythm.lastStepTick = tick;
    advanceLevel(world, level, events);
    return;
  }
  breakStreak(world, level.id, level.target, events);
  if (sameShapes(delivered, pattern[0] ?? [])) {
    world.rhythm.lastStepTick = tick;
    advanceLevel(world, level, events);
  }
}

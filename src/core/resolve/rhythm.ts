import type { RhythmStep } from "../config/levels";
import { SOURCE_INTERVAL } from "../config/timing";
import type { GameEvent } from "../events";
import type { Shape } from "../types";
import { currentLevel, type World } from "../world";
import { clearCounts, countQuota, quotaOpen } from "./demand";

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

/**
 * Étape finale d'un tick, pour une demande de motif : juge ensemble les livraisons du tick.
 * - Seules comptent les formes du motif : les autres sont livrées et jouent, sans effet.
 * - Un temps juste livre, en un seul tick, exactement les formes du pas attendu sur ce temps de la mesure,
 *   et suit directement le temps juste précédent ; il compte pour la part de sa combinaison, s'il y en a une.
 * - Un temps faux, manqué ou livré en deux fois remet les parts à zéro ; s'il livre le bon pas, il compte.
 * - Après un chargement (`lastBeat` null), les parts sauvegardées sont gardées si le temps suivant est juste.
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
    if (last !== null && beat > last + 1) clearCounts(world, level, events);
    return;
  }
  const continues = last === null || beat === last + 1;
  const matches = sameShapes(relevant, expectedStep(level.pattern, beat));
  if (!continues || !matches) clearCounts(world, level, events);
  if (!matches) return;
  world.rhythm.lastBeat = beat;
  const index = level.quotas.findIndex((quota, i) => quotaOpen(world, level, i) && sameShapes(relevant, quota.shapes));
  if (index !== -1) countQuota(world, level, index, events);
}

import { levelTarget, type LevelDefinition } from "../config/levels";
import type { GameEvent } from "../events";
import { currentLevel, type World } from "../world";

/** Parts vides pour un niveau (aucun niveau : aucune part). */
export const emptyCounts = (level: LevelDefinition | null): number[] => (level ? level.quotas.map(() => 0) : []);

/** Part `index` encore ouverte ? */
export const quotaOpen = (world: World, level: LevelDefinition, index: number): boolean =>
  (world.counts[index] ?? 0) < (level.quotas[index]?.count ?? 0);

function progressEvent(world: World, level: LevelDefinition): GameEvent {
  return { type: "GOAL_PROGRESS", levelId: level.id, progress: world.progress, target: levelTarget(level), counts: [...world.counts] };
}

/** Prépare la demande du niveau en cours : parts à zéro, pas de série de motif. */
export function resetDemand(world: World): void {
  world.counts = emptyCounts(currentLevel(world));
  world.progress = 0;
  world.rhythm.lastBeat = null;
}

/** Remet les parts à zéro (motif cassé) ; GOAL_PROGRESS seulement si quelque chose était compté. */
export function clearCounts(world: World, level: LevelDefinition, events: GameEvent[]): void {
  world.rhythm.lastBeat = null;
  if (world.progress === 0) return;
  world.counts = emptyCounts(level);
  world.progress = 0;
  events.push(progressEvent(world, level));
}

/**
 * Une livraison de plus pour la part `index` (GOAL_PROGRESS). Quand toutes les parts sont remplies,
 * le niveau est terminé (LEVEL_COMPLETE) et le suivant commence, avec des parts vides.
 */
export function countQuota(world: World, level: LevelDefinition, index: number, events: GameEvent[]): void {
  if (!quotaOpen(world, level, index)) return;
  world.counts[index] = (world.counts[index] ?? 0) + 1;
  world.progress += 1;
  events.push(progressEvent(world, level));
  if (level.quotas.some((_, i) => quotaOpen(world, level, i))) return;
  world.levelIndex += 1;
  resetDemand(world);
  const next = currentLevel(world);
  events.push({ type: "LEVEL_COMPLETE", levelId: level.id, ...(next ? { nextLevelId: next.id } : {}) });
}

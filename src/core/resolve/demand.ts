import { levelTarget, type LevelDefinition } from "../config/levels";
import type { GameEvent } from "../events";
import type { Vec2 } from "../grid";
import type { ItemToken } from "../types";
import { currentLevel, type World } from "../world";

/** Parts vides pour un niveau (aucun niveau : aucune part). */
export const emptyCounts = (level: LevelDefinition | null): number[] => (level ? level.quotas.map(() => 0) : []);

/** Part `index` encore ouverte ? */
export const quotaOpen = (world: World, level: LevelDefinition, index: number): boolean =>
  (world.counts[index] ?? 0) < (level.quotas[index]?.count ?? 0);

export function progressEvent(world: World, level: LevelDefinition): GameEvent {
  return { type: "GOAL_PROGRESS", levelId: level.id, progress: world.progress, target: levelTarget(level), counts: [...world.counts] };
}

/** Prépare la demande du niveau en cours : parts à zéro. */
export function resetDemand(world: World): void {
  world.counts = emptyCounts(currentLevel(world));
  world.progress = 0;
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
  completeLevel(world, level, events);
}

/** Le niveau demande-t-il des Mesures ou des Portées ? Elles doivent alors se suivre, sans rien d'autre entre elles. */
export const demandsSeries = (level: LevelDefinition): boolean => level.quotas.every((quota) => quota.kind !== "note");

/** Une livraison hors motif s'insère dans la série demandée (SERIES_BREAK) : le compte repart de zéro. */
export function breakSeries(world: World, level: LevelDefinition, { x, y }: Vec2, token: ItemToken, events: GameEvent[]): void {
  const lost = world.progress;
  events.push({ type: "SERIES_BREAK", x, y, token, lost });
  if (lost === 0) return;
  resetDemand(world);
  events.push(progressEvent(world, level));
}

/** Le niveau est terminé (LEVEL_COMPLETE) : le suivant commence aussitôt, dans le même monde. */
export function completeLevel(world: World, level: LevelDefinition, events: GameEvent[]): void {
  world.levelIndex += 1;
  resetDemand(world);
  const next = currentLevel(world);
  events.push({ type: "LEVEL_COMPLETE", levelId: level.id, ...(next ? { nextLevelId: next.id } : {}) });
}

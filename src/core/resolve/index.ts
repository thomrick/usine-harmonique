import type { GameEvent } from "../events";
import type { World } from "../world";
import { collectStep } from "./collect";
import { moveStep } from "./move";
import { spawnStep } from "./spawn";

/** Résout un tick de l'aval vers l'amont : collecteurs → déplacements → sources. */
export function resolveTick(world: World, tick: number): GameEvent[] {
  const events: GameEvent[] = [];
  collectStep(world, tick, events);
  moveStep(world, tick, events);
  spawnStep(world, tick, events);
  return events;
}

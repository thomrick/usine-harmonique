import type { GameEvent } from "../events";
import type { World } from "../world";
import { collectStep } from "./collect";
import { expireStep } from "./merger";
import { moveStep } from "./move";
import { spawnStep } from "./spawn";
import { victoryStep } from "./victory";

/**
 * Résout un tick : expirations du Fusionneur, puis de l'aval vers l'amont
 * (collecteurs → déplacements → sources), et enfin la victoire.
 */
export function resolveTick(world: World, tick: number): GameEvent[] {
  const events: GameEvent[] = [];
  expireStep(world, tick, events);
  collectStep(world, tick, events);
  moveStep(world, tick, events);
  spawnStep(world, tick, events);
  victoryStep(world, events);
  return events;
}

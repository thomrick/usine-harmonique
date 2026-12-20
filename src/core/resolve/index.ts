import type { GameEvent } from "../events";
import type { World } from "../world";
import { collectStep } from "./collect";
import { expireStep } from "./merger";
import { moveStep } from "./move";
import { playStep } from "./play";
import { scoreStep } from "./score";
import { spawnStep } from "./spawn";

/**
 * Résout un tick : expirations du Fusionneur, puis de l'aval vers l'amont
 * (collecteurs → déplacements → sources). Le bloc central joue ensuite les notes dont le temps
 * musical est venu ; une partition est jugée en dernier, sur toutes les notes jouées du tick.
 */
export function resolveTick(world: World, tick: number): GameEvent[] {
  const events: GameEvent[] = [];
  expireStep(world, tick, events);
  collectStep(world, tick, events);
  moveStep(world, tick, events);
  spawnStep(world, tick, events);
  playStep(world, tick, events);
  scoreStep(world, tick, events);
  return events;
}

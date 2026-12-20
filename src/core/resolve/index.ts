import type { GameEvent } from "../events";
import type { World } from "../world";
import { collectStep } from "./collect";
import { expireStep } from "./merger";
import { moveStep } from "./move";
import { rhythmStep } from "./rhythm";
import { spawnStep } from "./spawn";

/**
 * Résout un tick : expirations du Fusionneur, puis de l'aval vers l'amont
 * (collecteurs → déplacements → sources). La progression des niveaux suit les livraisons ;
 * une demande de motif est jugée en dernier, sur toutes les livraisons du tick.
 */
export function resolveTick(world: World, tick: number): GameEvent[] {
  const events: GameEvent[] = [];
  expireStep(world, tick, events);
  collectStep(world, tick, events);
  moveStep(world, tick, events);
  spawnStep(world, tick, events);
  rhythmStep(world, tick, events);
  return events;
}

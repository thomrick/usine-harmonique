import type { GameEvent } from "../events";
import type { World } from "../world";
import { collectStep } from "./collect";
import { expireStep } from "./merger";
import { moveStep } from "./move";
import { receiverStep } from "./receiver";
import { spawnStep } from "./spawn";

/**
 * Résout un tick : expirations du Fusionneur, puis de l'aval vers l'amont
 * (Récepteurs → déplacements → Sources). Les Récepteurs jouent en dernier : une Mesure reçue
 * pendant le tick commence aussitôt si rien n'est en cours de jeu.
 */
export function resolveTick(world: World, tick: number): GameEvent[] {
  const events: GameEvent[] = [];
  expireStep(world, tick, events);
  collectStep(world, tick, events);
  moveStep(world, tick, events);
  spawnStep(world, tick, events);
  receiverStep(world, tick, events);
  return events;
}

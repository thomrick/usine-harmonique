import type { GameEvent } from "../events";
import { cellIndex, DIRECTIONS, neighbor, opposite } from "../grid";
import { exitDirection, isCarrier } from "../machines";
import type { World } from "../world";
import { absorb, isReady } from "./carriers";

/**
 * Étape 1 : chaque collecteur absorbe les particules prêtes dont la sortie lui fait face.
 * Un Boucleur est laissé à l'étape 2 : ses deux sorties doivent partir ensemble.
 */
export function collectStep(world: World, tick: number, events: GameEvent[]): void {
  for (const collector of world.machines) {
    if (collector?.kind !== "collector") continue;
    for (const dir of DIRECTIONS) {
      const from = neighbor(world, collector.x, collector.y, dir);
      if (!from) continue;
      const index = cellIndex(world, from.x, from.y);
      const machine = world.machines[index] ?? null;
      const slot = world.items[index];
      if (!slot || !isCarrier(machine) || machine.kind === "looper") continue;
      if (exitDirection(machine) !== opposite(dir) || !isReady(slot, machine, tick)) continue;
      absorb(world, index, collector, tick, events);
    }
  }
}

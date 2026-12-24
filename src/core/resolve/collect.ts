import type { GameEvent } from "../events";
import { cellIndex, DIRECTIONS, neighbor, opposite } from "../grid";
import { exitDirection, isCarrier } from "../machines";
import type { World } from "../world";
import { isReady, noteExit } from "./carriers";
import { receive, receiverAccepts } from "./receiver";

/**
 * Étape 1 : chaque Récepteur absorbe les particules prêtes dont la sortie lui fait face.
 * Restent à l'étape 2 : le Boucleur (ses deux sorties partent ensemble), l'Imprimeur, et une Mesure
 * refusée par une file pleine (elle y sera signalée bloquée).
 */
export function collectStep(world: World, tick: number, events: GameEvent[]): void {
  for (const collector of world.machines) {
    if (collector?.kind !== "collector") continue;
    const { x, y } = collector;
    for (const dir of DIRECTIONS) {
      const from = neighbor(world, x, y, dir);
      if (!from) continue;
      const index = cellIndex(world, from.x, from.y);
      const machine = world.machines[index] ?? null;
      const slot = world.items[index];
      if (!slot || !isCarrier(machine) || machine.kind === "looper") continue;
      if (exitDirection(machine) !== opposite(dir) || !isReady(slot, machine, tick)) continue;
      if (!receiverAccepts(collector, slot.token)) continue;
      world.items[index] = null;
      noteExit(machine, slot.token, events);
      events.push({ type: "MOVE", fromX: from.x, fromY: from.y, toX: x, toY: y, token: slot.token });
      receive(world, collector, slot.token, events);
    }
  }
}

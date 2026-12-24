import type { GameEvent } from "../events";
import { cellIndex, DIRECTIONS, neighbor, opposite, type Direction } from "../grid";
import { exitDirection, isCarrier } from "../machines";
import { printerFront } from "../printer";
import type { World } from "../world";
import { isReady, noteExit } from "./carriers";
import { receive, receiverAccepts } from "./receiver";

/** Direction dans laquelle la particule de la case `index` sort à ce tick, ou null si elle n'est pas prête. */
function readyExit(world: World, index: number, tick: number): Direction | null {
  const machine = world.machines[index] ?? null;
  const slot = world.items[index];
  if (!slot || !machine) return null;
  if (machine.kind === "printer") {
    const front = printerFront(machine);
    return tick > slot.enteredAt && cellIndex(world, front.x, front.y) === index ? machine.dir : null;
  }
  // Le Boucleur attend l'étape 2 : ses deux sorties partent ensemble.
  if (!isCarrier(machine) || machine.kind === "looper" || !isReady(slot, machine, tick)) return null;
  return exitDirection(machine);
}

/**
 * Étape 1 : le Récepteur absorbe les particules prêtes à ses entrées, dans leur ordre de priorité
 * (gauche, haut, droite, bas). Une Mesure refusée par une file pleine sera signalée bloquée à l'étape 2.
 */
export function collectStep(world: World, tick: number, events: GameEvent[]): void {
  for (const { x, y } of world.entries) {
    for (const dir of DIRECTIONS) {
      const from = neighbor(world, x, y, dir);
      if (!from) continue;
      const index = cellIndex(world, from.x, from.y);
      const slot = world.items[index];
      if (!slot || readyExit(world, index, tick) !== opposite(dir) || !receiverAccepts(world, slot.token)) continue;
      const machine = world.machines[index] ?? null;
      world.items[index] = null;
      if (isCarrier(machine)) noteExit(machine, slot.token, events);
      events.push({ type: "MOVE", fromX: from.x, fromY: from.y, toX: x, toY: y, token: slot.token });
      receive(world, { x, y }, slot.token, events);
    }
  }
}

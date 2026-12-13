import type { GameEvent } from "../events";
import { cellAt, cellIndex, neighbor } from "../grid";
import { accepts, exitDirection, isCarrier } from "../machines";
import { transposeUp } from "../transpose";
import type { World } from "../world";
import { absorb, isReady, noteExit } from "./carriers";
import { feedMerger, mergerEntry } from "./merger";

const UNVISITED = 0;
const IN_PROGRESS = 1;
const DONE = 2;

/**
 * Étape 2 : transposition et déplacements, de l'aval vers l'amont.
 * Avant de pousser vers une case occupée, on résout d'abord la particule qui l'occupe :
 * une file pleine avance d'un bloc sans trou artificiel. Une boucle pleine reste bloquée.
 * À égalité (deux particules visent la même case), l'ordre des cases (ligne par ligne) décide.
 */
export function moveStep(world: World, tick: number, events: GameEvent[]): void {
  const state = new Uint8Array(world.items.length);

  const resolve = (index: number): void => {
    if (state[index] !== UNVISITED) return;
    state[index] = IN_PROGRESS;
    resolveCell(index);
    state[index] = DONE;
  };

  const resolveCell = (index: number): void => {
    const slot = world.items[index];
    const machine = world.machines[index] ?? null;
    if (!slot || !isCarrier(machine)) return;
    const { x, y } = cellAt(world, index);

    if (machine.kind === "transposer" && slot.transposedAt === null) {
      if (tick > slot.enteredAt) {
        const token = transposeUp(slot.token, world.scale.intervals.length);
        world.items[index] = { ...slot, token, transposedAt: tick };
        events.push({ type: "TRANSPOSE", x, y, token });
      }
      return;
    }
    if (!isReady(slot, machine, tick)) return;

    const exit = exitDirection(machine);
    const to = neighbor(world, x, y, exit);
    const targetIndex = to ? cellIndex(world, to.x, to.y) : -1;
    const target = to ? (world.machines[targetIndex] ?? null) : null;
    if (to && target?.kind === "collector") {
      absorb(world, index, target, events);
      return;
    }
    if (to && target?.kind === "merger") {
      // Un Accord prêt à sortir libère d'abord le Fusionneur.
      if (world.items[targetIndex]) resolve(targetIndex);
      const side = mergerEntry(world, targetIndex, target, exit);
      if (side) {
        world.items[index] = null;
        noteExit(machine, slot.token, events);
        events.push({ type: "MOVE", fromX: x, fromY: y, toX: to.x, toY: to.y, token: slot.token });
        feedMerger(world, targetIndex, target, side, slot.token, tick, events);
        return;
      }
    } else if (to && accepts(target, exit, slot.token)) {
      if (world.items[targetIndex]) resolve(targetIndex);
      if (!world.items[targetIndex]) {
        world.items[targetIndex] = { token: slot.token, enteredAt: tick, transposedAt: null };
        world.items[index] = null;
        noteExit(machine, slot.token, events);
        events.push({ type: "MOVE", fromX: x, fromY: y, toX: to.x, toY: to.y, token: slot.token });
        return;
      }
    }
    events.push({ type: "BLOCKED", x, y, token: slot.token });
  };

  for (let index = 0; index < world.items.length; index++) resolve(index);
}

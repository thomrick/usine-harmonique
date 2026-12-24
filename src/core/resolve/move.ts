import type { GameEvent } from "../events";
import { isSheet } from "../types";
import { cellAt } from "../grid";
import { exitDirection, isCarrier } from "../machines";
import { transposeUp } from "../transpose";
import type { World } from "../world";
import { isReady, noteExit } from "./carriers";
import { planDelivery, type MoveContext } from "./deliver";
import { resolveLooper } from "./looper";
import { resolvePrinter } from "./printer";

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
  const ctx: MoveContext = { world, tick, events, resolve };

  const resolveCell = (index: number): void => {
    const slot = world.items[index];
    const machine = world.machines[index] ?? null;
    if (slot && machine?.kind === "printer") return resolvePrinter(ctx, index, machine, slot);
    if (!slot || !isCarrier(machine)) return;
    const from = cellAt(world, index);

    if (machine.kind === "transposer" && slot.transposedAt === null) {
      if (tick > slot.enteredAt && !isSheet(slot.token)) {
        const token = transposeUp(slot.token, world.scale.intervals.length);
        world.items[index] = { ...slot, token, transposedAt: tick };
        events.push({ type: "TRANSPOSE", x: from.x, y: from.y, token });
      }
      return;
    }
    if (!isReady(slot, machine, tick)) return;
    if (machine.kind === "looper") {
      resolveLooper(ctx, index, machine, slot);
      return;
    }

    const delivery = planDelivery(ctx, from, exitDirection(machine), slot.token);
    if (!delivery) {
      events.push({ type: "BLOCKED", x: from.x, y: from.y, token: slot.token });
      return;
    }
    world.items[index] = null;
    noteExit(machine, slot.token, events);
    delivery(slot.token);
  };

  for (let index = 0; index < world.items.length; index++) resolve(index);
}

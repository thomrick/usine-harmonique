import type { GameEvent } from "../events";
import type { MusicNoteToken } from "../types";
import { cellAt } from "../grid";
import { isPitched } from "../config/voices";
import { exitDirection, isCarrier, type CarrierMachine } from "../machines";
import { gateOpen, harmonize, musicalTick } from "../music-machines";
import { noteIndex } from "../notes";
import { transposeUp } from "../transpose";
import type { World } from "../world";
import { isReady, noteExit } from "./carriers";
import { planDelivery, type MoveContext } from "./deliver";
import { resolveLooper } from "./looper";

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
    if (!slot || !isCarrier(machine)) return;
    const from = cellAt(world, index);

    if (machine.kind === "transposer" && slot.transposedAt === null) {
      if (tick > slot.enteredAt) {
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

    if (machine.kind === "gate" && !passGate(machine, slot.token)) {
      world.items[index] = null;
      events.push({ type: "DROP", x: from.x, y: from.y, token: slot.token });
      return;
    }
    const token = machine.kind === "harmonizer" ? harmonize(slot.token, tick, world.scale) : slot.token;
    const delivery = planDelivery(ctx, from, exitDirection(machine), token);
    if (!delivery) {
      events.push({ type: "BLOCKED", x: from.x, y: from.y, token: slot.token });
      return;
    }
    world.items[index] = null;
    noteExit(machine, token, events);
    if (machine.kind === "harmonizer") events.push({ type: "HARMONIZE", x: from.x, y: from.y, token });
    delivery(token);
  };

  /** La Porte retient la note qui passe (aide à la programmation) et s'ouvre selon son temps musical. */
  const passGate = (gate: Extract<CarrierMachine, { kind: "gate" }>, token: MusicNoteToken): boolean => {
    const index = isPitched(token.shape) ? noteIndex(token.degree, token.octaveOffset, world.scale.intervals.length) : null;
    gate.lastNote = { shape: token.shape, index };
    return gateOpen(gate, musicalTick(token, tick));
  };

  for (let index = 0; index < world.items.length; index++) resolve(index);
}

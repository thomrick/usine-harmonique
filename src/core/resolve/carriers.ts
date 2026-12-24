import type { GameEvent } from "../events";
import type { CarrierMachine } from "../machines";
import type { ItemToken } from "../types";
import type { ItemSlot } from "../world";

/** Une particule peut-elle quitter sa case à ce tick ? (voir docs/02 §5.3) */
export function isReady(slot: ItemSlot, machine: CarrierMachine, tick: number): boolean {
  if (machine.kind === "transposer") return slot.transposedAt !== null && tick > slot.transposedAt;
  return tick > slot.enteredAt;
}

/** Une particule quitte sa machine : un Diviseur émet SPLIT puis bascule de côté (alternance stricte). */
export function noteExit(machine: CarrierMachine, token: ItemToken, events: GameEvent[]): void {
  if (machine.kind !== "splitter") return;
  events.push({ type: "SPLIT", x: machine.x, y: machine.y, side: machine.nextSide, token });
  machine.nextSide = machine.nextSide === "LEFT" ? "RIGHT" : "LEFT";
}

import type { GameEvent } from "../events";
import { cellAt } from "../grid";
import type { CarrierMachine, CollectorMachine } from "../machines";
import type { ItemSlot, World } from "../world";

/** Une particule peut-elle quitter sa case à ce tick ? (voir docs §3.3) */
export function isReady(slot: ItemSlot, machine: CarrierMachine, tick: number): boolean {
  if (machine.kind === "transposer") return slot.transposedAt !== null && tick > slot.transposedAt;
  return tick > slot.enteredAt;
}

/** Le collecteur absorbe la particule de la case `fromIndex` et met à jour sa jauge. */
export function absorb(world: World, fromIndex: number, collector: CollectorMachine, events: GameEvent[]): void {
  const slot = world.items[fromIndex];
  if (!slot) return;
  world.items[fromIndex] = null;
  const from = cellAt(world, fromIndex);
  const { x, y } = collector;
  const token = slot.token;
  events.push({ type: "MOVE", fromX: from.x, fromY: from.y, toX: x, toY: y, token });

  if (token.degree === collector.expectedDegree) {
    collector.progress = Math.min(collector.progress + 1, collector.target);
    if (collector.progress === collector.target) collector.completed = true;
    events.push({ type: "COLLECT_SUCCESS", x, y, token, progress: collector.progress, target: collector.target });
  } else {
    collector.progress = 0;
    events.push({ type: "COLLECT_FAIL", x, y, token });
  }
}

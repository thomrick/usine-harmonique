import type { GameEvent } from "../events";
import { cellAt } from "../grid";
import { isCarrier, type CarrierMachine, type CollectorMachine } from "../machines";
import { matchesQuota } from "../notes";
import type { MusicNoteToken } from "../types";
import { currentLevel, type ItemSlot, type World } from "../world";
import { countQuota, quotaOpen } from "./demand";

/** Une particule peut-elle quitter sa case à ce tick ? (voir docs §3.3) */
export function isReady(slot: ItemSlot, machine: CarrierMachine, tick: number): boolean {
  if (machine.kind === "transposer") return slot.transposedAt !== null && tick > slot.transposedAt;
  return tick > slot.enteredAt;
}

/** Une particule quitte sa machine : un Diviseur émet SPLIT puis bascule de côté (alternance stricte). */
export function noteExit(machine: CarrierMachine, token: MusicNoteToken, events: GameEvent[]): void {
  if (machine.kind !== "splitter") return;
  events.push({ type: "SPLIT", x: machine.x, y: machine.y, side: machine.nextSide, token });
  machine.nextSide = machine.nextSide === "LEFT" ? "RIGHT" : "LEFT";
}

/** Le collecteur absorbe la particule de la case `fromIndex` et la livre au bloc central. */
export function absorb(
  world: World,
  fromIndex: number,
  collector: CollectorMachine,
  events: GameEvent[],
): void {
  const slot = world.items[fromIndex];
  if (!slot) return;
  world.items[fromIndex] = null;
  const from = cellAt(world, fromIndex);
  const { x, y } = collector;
  const token = slot.token;
  const carrier = world.machines[fromIndex] ?? null;
  if (isCarrier(carrier)) noteExit(carrier, token, events);
  events.push({ type: "MOVE", fromX: from.x, fromY: from.y, toX: x, toY: y, token });

  deliverToHub(world, collector, token, events);
}

/**
 * La particule `token` entre dans le Collecteur et rejoint le bloc central (COLLECT).
 * Si elle remplit une part ouverte de la demande (bonne forme, bonne note), elle compte ; sinon
 * elle est livrée sans compter, sans pénalité. Pour un motif, la livraison est notée et jugée
 * en fin de tick, avec les autres livraisons du même tick (resolve/rhythm.ts).
 */
export function deliverToHub(world: World, collector: CollectorMachine, token: MusicNoteToken, events: GameEvent[]): void {
  const { x, y } = collector;
  events.push({ type: "COLLECT", x, y, token });
  const level = currentLevel(world);
  if (!level) return;
  if (level.pattern !== undefined) {
    world.rhythm.delivered.push(token.shape);
    return;
  }
  const scaleLength = world.scale.intervals.length;
  const index = level.quotas.findIndex((quota, i) => quotaOpen(world, level, i) && matchesQuota(quota, token, scaleLength));
  if (index !== -1) countQuota(world, level, index, events);
}

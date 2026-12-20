import type { GameEvent } from "../events";
import { cellAt } from "../grid";
import { isCarrier, type CarrierMachine, type CollectorMachine } from "../machines";
import { matchesQuota } from "../notes";
import type { MusicNoteToken } from "../types";
import { currentLevel, type ItemSlot, type World } from "../world";
import { countQuota, quotaOpen } from "./demand";
import { playNote } from "./play";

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
  tick: number,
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

  deliverToHub(world, collector, token, tick, events);
}

/**
 * La particule `token` entre dans le Collecteur et rejoint le bloc central (COLLECT).
 * - Elle est jouée à son temps musical (`playAt`) : tout de suite si elle est à l'heure pile, en
 *   retard ou sans temps musical, sinon elle attend dans la file du bloc (resolve/play.ts).
 * - Demande par livraisons : si elle remplit une part ouverte (bonne forme, bonne note), elle compte ;
 *   sinon elle est livrée sans compter, sans pénalité.
 */
export function deliverToHub(
  world: World,
  collector: CollectorMachine,
  token: MusicNoteToken,
  tick: number,
  events: GameEvent[],
): void {
  const { x, y } = collector;
  events.push({ type: "COLLECT", x, y, token });
  if (token.playAt !== undefined && token.playAt > tick) world.hubQueue.push({ token, x, y });
  else playNote(world, token, x, y, tick, events);
  const level = currentLevel(world);
  if (!level || level.score) return;
  const scaleLength = world.scale.intervals.length;
  const index = level.quotas.findIndex((quota, i) => quotaOpen(world, level, i) && matchesQuota(quota, token, scaleLength));
  if (index !== -1) countQuota(world, level, index, events);
}

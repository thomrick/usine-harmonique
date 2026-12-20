import type { GameEvent } from "../events";
import { cellAt } from "../grid";
import { isCarrier, type CarrierMachine, type CollectorMachine } from "../machines";
import { matchesLevel } from "../notes";
import type { LevelDefinition } from "../config/levels";
import type { MusicNoteToken } from "../types";
import { currentLevel, type ItemSlot, type World } from "../world";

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
 * Si elle répond à une demande de forme, la progression avance ; une particule qui n'y répond pas
 * est livrée sans compter, sans pénalité. Pour un motif, la livraison est notée et jugée
 * en fin de tick, avec les autres livraisons du même tick (resolve/rhythm.ts).
 */
export function deliverToHub(world: World, collector: CollectorMachine, token: MusicNoteToken, events: GameEvent[]): void {
  const { x, y } = collector;
  events.push({ type: "COLLECT", x, y, token });
  const level = currentLevel(world);
  if (level?.pattern !== undefined) world.rhythm.delivered.push(token.shape);
  if (!level || !matchesLevel(level, token, world.scale.intervals.length)) return;
  advanceLevel(world, level, events);
}

/**
 * Un pas de plus vers la cible du niveau (GOAL_PROGRESS) ; à la cible, le niveau est terminé
 * (LEVEL_COMPLETE) et le suivant commence.
 */
export function advanceLevel(world: World, level: LevelDefinition, events: GameEvent[]): void {
  world.progress = Math.min(world.progress + 1, level.target);
  events.push({ type: "GOAL_PROGRESS", levelId: level.id, progress: world.progress, target: level.target });
  if (world.progress < level.target) return;
  world.levelIndex += 1;
  world.progress = 0;
  world.rhythm.lastStepTick = null;
  const next = currentLevel(world);
  events.push({ type: "LEVEL_COMPLETE", levelId: level.id, ...(next ? { nextLevelId: next.id } : {}) });
}

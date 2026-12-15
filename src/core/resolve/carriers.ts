import type { GameEvent } from "../events";
import { cellAt } from "../grid";
import { echoCount, isCarrier, type CarrierMachine, type CollectorMachine } from "../machines";
import { matchesExpectation } from "../notes";
import type { MusicNoteToken } from "../types";
import type { ItemSlot, World } from "../world";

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

/** Le collecteur absorbe la particule de la case `fromIndex` et met à jour sa jauge. */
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

  scoreCollect(world, collector, token, tick, events);
}

/** Le collecteur accepte-t-il `token` à ce tick ? (bonne note, et sur le temps si `beatPeriod`) */
const isValidCollect = (world: World, collector: CollectorMachine, token: MusicNoteToken, tick: number): boolean =>
  matchesExpectation(collector, token, world.scale.intervals.length) &&
  (collector.beatPeriod === undefined || tick % collector.beatPeriod === 0);

/** La particule `token` entre dans le collecteur au tick `tick` : la jauge monte, ou retombe à 0. */
export function scoreCollect(
  world: World,
  collector: CollectorMachine,
  token: MusicNoteToken,
  tick: number,
  events: GameEvent[],
): void {
  const { x, y } = collector;
  if (isValidCollect(world, collector, token, tick)) {
    collector.progress = Math.min(collector.progress + 1, collector.target);
    collector.recentEchoes.push((token.echo ?? 0) > 0);
    if (collector.recentEchoes.length > collector.target) collector.recentEchoes.shift();
    const echoes = collector.minEchoes === undefined ? {} : { echoes: echoCount(collector) };
    events.push({ type: "COLLECT_SUCCESS", x, y, token, progress: collector.progress, target: collector.target, ...echoes });
  } else {
    collector.progress = 0;
    collector.recentEchoes.length = 0;
    events.push({ type: "COLLECT_FAIL", x, y, token });
  }
}

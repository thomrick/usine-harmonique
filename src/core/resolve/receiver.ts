import { BAR_TICKS, RECEIVER_QUEUE_MAX, SLOT_TICKS } from "../config/timing";
import type { GameEvent } from "../events";
import type { Vec2 } from "../grid";
import { matchesQuota } from "../notes";
import { isBar, type ItemToken } from "../types";
import { currentLevel, type World } from "../world";
import { breakSeries, countQuota, demandsSeries, quotaOpen } from "./demand";

/** Le Récepteur peut-il absorber `token` ? Toujours une Note ; une Mesure, s'il reste de la place dans sa file. */
export const receiverAccepts = (world: World, token: ItemToken): boolean =>
  !isBar(token) || world.receiver.queue.length < RECEIVER_QUEUE_MAX;

/**
 * Le Récepteur absorbe `token` par l'entrée (x, y) (COLLECT). Une Note est jouée aussitôt (PLAY) ; une
 * Mesure rejoint la file, d'où `receiverStep` la tire dans le même tick si rien n'est en cours de jeu.
 * Si elle remplit une part ouverte de la demande, la livraison compte ; sinon elle est jouée sans compter.
 * Quand le niveau ne demande que des Mesures, une Note seule casse leur série.
 */
export function receive(world: World, { x, y }: Vec2, token: ItemToken, events: GameEvent[]): void {
  events.push({ type: "COLLECT", x, y, token });
  if (isBar(token)) world.receiver.queue.push({ bar: token, x, y });
  else events.push({ type: "PLAY", x, y, token });
  const level = currentLevel(world);
  if (!level) return;
  if (!isBar(token) && demandsSeries(level)) return breakSeries(world, level, { x, y }, token, events);
  const scaleLength = world.scale.intervals.length;
  const index = level.quotas.findIndex((quota, i) => quotaOpen(world, level, i) && matchesQuota(quota, token, scaleLength));
  if (index !== -1) countQuota(world, level, index, events);
}

/**
 * Étape finale d'un tick : le Récepteur avance la lecture de sa Mesure, une case par croche.
 * Une Mesure finie laisse aussitôt la place à la suivante de la file, sans trou.
 */
export function receiverStep(world: World, tick: number, events: GameEvent[]): void {
  const { receiver } = world;
  if (receiver.playing && tick - receiver.playing.startedAt >= BAR_TICKS) {
    receiver.playing = null;
    events.push({ type: "BAR_END" });
  }
  if (!receiver.playing) {
    const next = receiver.queue.shift();
    if (!next) return;
    receiver.playing = { ...next, startedAt: tick };
    events.push({ type: "BAR_START", x: next.x, y: next.y, token: next.bar });
  }
  const { bar, startedAt, x, y } = receiver.playing;
  const elapsed = tick - startedAt;
  const note = elapsed % SLOT_TICKS === 0 ? bar.slots[elapsed / SLOT_TICKS] : null;
  if (note) events.push({ type: "PLAY", x, y, token: note });
}

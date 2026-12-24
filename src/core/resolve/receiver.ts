import { BAR_TICKS, RECEIVER_QUEUE_MAX, SLOT_TICKS } from "../config/timing";
import type { GameEvent } from "../events";
import type { CollectorMachine } from "../machines";
import { matchesQuota } from "../notes";
import { isBar, type ItemToken } from "../types";
import { currentLevel, type World } from "../world";
import { countQuota, quotaOpen } from "./demand";

/** Le Récepteur peut-il absorber `token` ? Toujours une Note ; une Mesure, s'il reste de la place dans sa file. */
export const receiverAccepts = (collector: CollectorMachine, token: ItemToken): boolean =>
  !isBar(token) || collector.queue.length < RECEIVER_QUEUE_MAX;

/**
 * Le Récepteur absorbe `token` (COLLECT). Une Note est jouée aussitôt (PLAY) ; une Mesure rejoint la file,
 * d'où `receiverStep` la tire dans le même tick si rien n'est en cours de jeu.
 * Si elle remplit une part ouverte de la demande, la livraison compte ; sinon elle est jouée sans compter.
 */
export function receive(world: World, collector: CollectorMachine, token: ItemToken, events: GameEvent[]): void {
  const { x, y } = collector;
  events.push({ type: "COLLECT", x, y, token });
  if (isBar(token)) collector.queue.push(token);
  else events.push({ type: "PLAY", x, y, token });
  const level = currentLevel(world);
  if (!level) return;
  const scaleLength = world.scale.intervals.length;
  const index = level.quotas.findIndex((quota, i) => quotaOpen(world, level, i) && matchesQuota(quota, token, scaleLength));
  if (index !== -1) countQuota(world, level, index, events);
}

/**
 * Étape finale d'un tick : chaque Récepteur avance la lecture de sa Mesure, une case par croche.
 * Une Mesure finie laisse aussitôt la place à la suivante de la file, sans trou.
 */
export function receiverStep(world: World, tick: number, events: GameEvent[]): void {
  for (const collector of world.machines) {
    if (collector?.kind !== "collector") continue;
    const { x, y } = collector;
    if (collector.playing && tick - collector.playing.startedAt >= BAR_TICKS) {
      collector.playing = null;
      events.push({ type: "BAR_END", x, y });
    }
    if (!collector.playing) {
      const bar = collector.queue.shift();
      if (!bar) continue;
      collector.playing = { bar, startedAt: tick };
      events.push({ type: "BAR_START", x, y, token: bar });
    }
    const elapsed = tick - collector.playing.startedAt;
    const note = elapsed % SLOT_TICKS === 0 ? collector.playing.bar.slots[elapsed / SLOT_TICKS] : null;
    if (note) events.push({ type: "PLAY", x, y, token: note });
  }
}

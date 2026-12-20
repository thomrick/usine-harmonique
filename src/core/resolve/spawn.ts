import type { GameEvent } from "../events";
import { cellIndex, neighbor } from "../grid";
import { accepts, isCarrier, type SourceMachine } from "../machines";
import type { MusicNoteToken } from "../types";
import { createTokenId, type World } from "../world";
import { feedMerger, mergerEntry } from "./merger";

/** Particule extraite au tick `tick` ; son temps musical est fixé dès l'extraction (latence de la carte). */
const createToken = (world: World, source: SourceMachine, tick: number): MusicNoteToken => ({
  id: createTokenId(world),
  degree: source.degree,
  octaveOffset: source.octaveOffset,
  shape: source.shape,
  ...(world.latency !== null ? { playAt: tick + world.latency } : {}),
});

/** La Source émet-elle à ce tick ? Sur sa cadence, décalée de `offset`. */
export const emitsAt = (source: SourceMachine, tick: number): boolean =>
  (((tick - source.offset) % source.interval) + source.interval) % source.interval === 0;

/**
 * Étape 3 : chaque source, sur sa cadence, pose son token sur la case devant elle.
 * Sortie bloquée → elle garde le token et émet BLOCKED (voir docs §3.2).
 */
export function spawnStep(world: World, tick: number, events: GameEvent[]): void {
  for (const source of world.machines) {
    if (source?.kind !== "source" || !emitsAt(source, tick)) continue;
    const token = source.held ?? createToken(world, source, tick);
    const to = neighbor(world, source.x, source.y, source.dir);
    const targetIndex = to ? cellIndex(world, to.x, to.y) : -1;
    const target = to ? (world.machines[targetIndex] ?? null) : null;
    const side = to && target?.kind === "merger" ? mergerEntry(world, targetIndex, target, source.dir) : null;

    if (to && target?.kind === "merger" && side) {
      source.held = null;
      events.push({ type: "SPAWN", x: to.x, y: to.y, token });
      feedMerger(world, targetIndex, target, side, token, tick, events);
    } else if (to && isCarrier(target) && accepts(target, source.dir, token) && !world.items[targetIndex]) {
      world.items[targetIndex] = { token, enteredAt: tick, transposedAt: null };
      source.held = null;
      events.push({ type: "SPAWN", x: to.x, y: to.y, token });
    } else {
      source.held = token;
      events.push({ type: "BLOCKED", x: source.x, y: source.y, token });
    }
  }
}

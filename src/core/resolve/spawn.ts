import type { GameEvent } from "../events";
import { cellIndex, neighbor } from "../grid";
import { accepts, isCarrier, type SourceMachine } from "../machines";
import type { MusicNoteToken } from "../types";
import { createTokenId, type World } from "../world";
import { feedMerger, mergerEntry } from "./merger";

const createToken = (world: World, source: SourceMachine): MusicNoteToken => ({
  id: createTokenId(world),
  degree: source.degree,
  octaveOffset: source.octaveOffset,
  timbre: source.timbre,
});

/**
 * Étape 3 : chaque source, sur son cycle, pose son token sur la case devant elle.
 * Sortie bloquée → elle garde le token et émet BLOCKED (voir docs §3.2).
 */
export function spawnStep(world: World, tick: number, events: GameEvent[]): void {
  for (const source of world.machines) {
    if (source?.kind !== "source" || tick % source.interval !== 0) continue;
    const token = source.held ?? createToken(world, source);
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

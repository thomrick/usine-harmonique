import type { GameEvent } from "../events";
import { cellIndex, neighbor } from "../grid";
import { accepts, isCarrier, type SourceMachine } from "../machines";
import type { MusicNoteToken } from "../types";
import type { World } from "../world";

function createToken(world: World, source: SourceMachine): MusicNoteToken {
  const id = `n${world.nextTokenId}`;
  world.nextTokenId += 1;
  return { id, degree: source.degree, octaveOffset: 0, timbre: source.timbre };
}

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

    if (to && isCarrier(target) && accepts(target, source.dir) && !world.items[targetIndex]) {
      world.items[targetIndex] = { token, enteredAt: tick, transposedAt: null };
      source.held = null;
      events.push({ type: "SPAWN", x: to.x, y: to.y, token });
    } else {
      source.held = token;
      events.push({ type: "BLOCKED", x: source.x, y: source.y, token });
    }
  }
}

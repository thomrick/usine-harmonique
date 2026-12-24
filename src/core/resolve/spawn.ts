import { BAR_SLOTS, type ItemToken } from "../types";
import { neighbor } from "../grid";
import type { SourceMachine } from "../machines";
import type { GameEvent } from "../events";
import { createTokenId, type World } from "../world";
import { planFeed, type MoveContext } from "./deliver";

/** Particule extraite : une Note, ou une Mesure vierge. */
function createToken(world: World, { shape, degree, octaveOffset }: SourceMachine): ItemToken {
  const id = createTokenId(world);
  if (shape === "bar") return { id, slots: Array.from({ length: BAR_SLOTS }, () => null), printed: false };
  return { id, degree, octaveOffset, shape };
}

/**
 * Étape 3 : chaque Source, sur sa cadence, pose sa particule sur la case devant elle.
 * Sortie bloquée → elle la garde et émet BLOCKED (voir docs/02 §5.2).
 */
export function spawnStep(world: World, tick: number, events: GameEvent[]): void {
  // Les déplacements du tick sont terminés : une case encore occupée le reste.
  const ctx: MoveContext = { world, tick, events, resolve: () => undefined };
  for (const source of world.machines) {
    if (source?.kind !== "source" || tick % source.interval !== 0) continue;
    const token = source.held ?? createToken(world, source);
    const to = neighbor(world, source.x, source.y, source.dir);
    const feed = to && planFeed(ctx, to, source.dir, token);
    if (feed) {
      source.held = null;
      events.push({ type: "SPAWN", x: to.x, y: to.y, token });
      feed(token);
    } else {
      source.held = token;
      events.push({ type: "BLOCKED", x: source.x, y: source.y, token });
    }
  }
}

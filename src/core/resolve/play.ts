import type { GameEvent } from "../events";
import type { MusicNoteToken } from "../types";
import type { World } from "../world";

/**
 * Le bloc central joue `token` (PLAY), livré par le Collecteur (x, y) ; la note est retenue pour le
 * jugement de la partition. `late` : elle est arrivée après son temps musical (trajet trop long, bouchon).
 */
export function playNote(world: World, token: MusicNoteToken, x: number, y: number, tick: number, events: GameEvent[]): void {
  const late = token.playAt !== undefined && token.playAt < tick;
  events.push({ type: "PLAY", x, y, token, late });
  world.judge.played.push(token);
}

/** Joue les notes de la file du bloc central dont le temps musical est venu. */
export function playStep(world: World, tick: number, events: GameEvent[]): void {
  if (world.hubQueue.length === 0) return;
  const waiting: typeof world.hubQueue = [];
  for (const note of world.hubQueue) {
    if ((note.token.playAt ?? tick) <= tick) playNote(world, note.token, note.x, note.y, tick, events);
    else waiting.push(note);
  }
  world.hubQueue = waiting;
}

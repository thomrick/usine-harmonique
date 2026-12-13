import { MERGER_TOLERANCE } from "../config/timing";
import type { GameEvent } from "../events";
import type { Direction } from "../grid";
import { mergerInputSide, otherSide, SIDES, type MergerMachine, type SplitSide } from "../machines";
import { tokenNotes } from "../notes";
import type { MusicNoteToken } from "../types";
import { createTokenId, type World } from "../world";

/**
 * Étape 0, avant tout déplacement : une particule arrivée au tick `a` et toujours seule
 * au tick `a + tolérance + 1` est détruite (FUSE_FAIL).
 */
export function expireStep(world: World, tick: number, events: GameEvent[]): void {
  for (const merger of world.machines) {
    if (merger?.kind !== "merger") continue;
    for (const side of SIDES) {
      const waiting = merger.waiting[side];
      if (!waiting || tick <= waiting.arrivedAt + MERGER_TOLERANCE) continue;
      merger.waiting[side] = null;
      if (!waiting.measured) merger.expired[side] = waiting.arrivedAt;
      events.push({ type: "FUSE_FAIL", x: merger.x, y: merger.y, token: waiting.token });
    }
  }
}

/**
 * Entrée par laquelle une particule allant vers `moveDir` peut entrer dans le Fusionneur,
 * ou null : arrière / avant, entrée déjà occupée, ou Accord pas encore sorti.
 */
export function mergerEntry(world: World, index: number, merger: MergerMachine, moveDir: Direction): SplitSide | null {
  const side = mergerInputSide(merger.dir, moveDir);
  if (!side || merger.waiting[side] || world.items[index]) return null;
  return side;
}

/** Une particule entre par `side` : elle fusionne avec celle qui attend en face, sinon elle attend. */
export function feedMerger(
  world: World,
  index: number,
  merger: MergerMachine,
  side: SplitSide,
  token: MusicNoteToken,
  tick: number,
  events: GameEvent[],
): void {
  const previous = merger.lastArrival[side];
  merger.lastArrival[side] = tick;
  const partner = merger.waiting[otherSide(side)];
  if (partner) {
    merger.waiting[otherSide(side)] = null;
    const chord = fuse(world, partner.token, token);
    world.items[index] = { token: chord, enteredAt: tick, transposedAt: null };
    events.push({ type: "FUSE", x: merger.x, y: merger.y, token: chord, inputs: [partner.token, token] });
    return;
  }
  const period = previous === null ? null : tick - previous;
  const measured = reportOffset(merger, side, tick, period, events);
  merger.waiting[side] = { token, arrivedAt: tick, measured };
}

/** Accord : index absolus triés, nouvel id ; degré, octave et timbre de la note la plus grave. */
function fuse(world: World, a: MusicNoteToken, b: MusicNoteToken): MusicNoteToken {
  const size = world.scale.intervals.length;
  const notesA = tokenNotes(a, size);
  const notesB = tokenNotes(b, size);
  const low = Math.min(...notesA) <= Math.min(...notesB) ? a : b;
  return {
    id: createTokenId(world),
    degree: low.degree,
    octaveOffset: low.octaveOffset,
    timbre: low.timbre,
    chordDegrees: [...notesA, ...notesB].sort((p, q) => p - q),
  };
}

/**
 * Aide au réglage : quand une particule arrive seule alors que sa partenaire d'en face vient
 * d'expirer, on mesure l'écart et on indique quelle branche rallonger (FUSE_OFFSET).
 * L'écart est ramené à la période des arrivées sur cette entrée, pour viser la partenaire
 * la plus proche (passée ou suivante). Sans période connue, on attend la mesure suivante.
 * Renvoie vrai si la particule a servi à une mesure.
 */
function reportOffset(
  merger: MergerMachine,
  side: SplitSide,
  tick: number,
  period: number | null,
  events: GameEvent[],
): boolean {
  const other = otherSide(side);
  const expiredAt = merger.expired[other];
  if (expiredAt === null || period === null || period <= 0) return false;
  merger.expired.LEFT = null;
  merger.expired.RIGHT = null;
  const lag = (tick - expiredAt) % period; // l'autre branche est en avance de `lag` ticks
  const early = lag <= period / 2 ? { side: other, ticks: lag } : { side, ticks: period - lag };
  if (early.ticks > MERGER_TOLERANCE) {
    events.push({ type: "FUSE_OFFSET", x: merger.x, y: merger.y, side: early.side, ticks: early.ticks });
  }
  return true;
}

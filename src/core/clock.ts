import { ticksPerBar, type TimingConfig } from "./config/timing";
import type { GameEvent } from "./events";

/** Position musicale d'un tick (fonction pure). */
export interface MusicalPosition {
  readonly bar: number;
  readonly beat: number;
  readonly sixteenth: number;
}

export function positionOf(tick: number, config: TimingConfig): MusicalPosition {
  if (!Number.isInteger(tick) || tick < 0) {
    throw new RangeError(`tick invalide : ${tick}`);
  }
  const perBar = ticksPerBar(config);
  const inBar = tick % perBar;
  return {
    bar: Math.floor(tick / perBar),
    beat: Math.floor(inBar / config.ticksPerBeat),
    sixteenth: inBar % config.ticksPerBeat,
  };
}

/** Événements d'horloge produits par un tick donné. */
export function clockEvents(tick: number, config: TimingConfig): GameEvent[] {
  const pos = positionOf(tick, config);
  if (pos.sixteenth !== 0) return [];
  const events: GameEvent[] = [];
  if (pos.beat === 0) events.push({ type: "BAR", tick, bar: pos.bar });
  events.push({ type: "BEAT", tick, beat: pos.beat, isDownbeat: pos.beat === 0 });
  return events;
}

/** Durée d'un tick en secondes pour un tempo donné. */
export const tickDurationSeconds = (config: TimingConfig): number =>
  60 / config.bpm / config.ticksPerBeat;

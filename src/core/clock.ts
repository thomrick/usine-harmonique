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

/** Événement d'horloge BEAT produit par un tick donné (sur chaque temps). */
export function clockEvents(tick: number, config: TimingConfig): GameEvent[] {
  const pos = positionOf(tick, config);
  if (pos.sixteenth !== 0) return [];
  return [{ type: "BEAT", tick, beat: pos.beat, isDownbeat: pos.beat === 0 }];
}

/** Durée d'un tick en secondes pour un tempo donné. */
export const tickDurationSeconds = (config: TimingConfig): number =>
  60 / config.bpm / config.ticksPerBeat;

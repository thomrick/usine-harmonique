import { clockEvents } from "./clock";
import { DEFAULT_TIMING, type TimingConfig } from "./config/timing";
import type { GameEvent } from "./events";

export interface SimulationState {
  readonly tick: number;
}

/**
 * Simulation déterministe avancée par ticks discrets.
 * Ne dépend ni du framerate, ni de l'audio, ni du DOM.
 */
export class Simulation {
  private currentTick = -1;

  constructor(readonly timing: TimingConfig = DEFAULT_TIMING) {}

  get state(): SimulationState {
    return { tick: this.currentTick };
  }

  step(tick: number): GameEvent[] {
    if (tick !== this.currentTick + 1) {
      throw new RangeError(`tick attendu ${this.currentTick + 1}, reçu ${tick}`);
    }
    this.currentTick = tick;
    return clockEvents(tick, this.timing);
  }

  reset(): void {
    this.currentTick = -1;
  }
}

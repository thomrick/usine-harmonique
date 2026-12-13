import {
  placeMachine,
  removeMachine,
  rotateMachine,
  setMachineDirection,
} from "./actions";
import { clockEvents } from "./clock";
import type { LevelDefinition } from "./config/levels";
import { DEFAULT_TIMING, type TimingConfig } from "./config/timing";
import type { GameEvent } from "./events";
import type { Direction } from "./grid";
import type { CarrierMachine, PlaceableKind } from "./machines";
import { resolveTick } from "./resolve";
import type { Result } from "./result";
import type { MusicNoteToken } from "./types";
import { createWorld, isComplete, resetRun, type World } from "./world";

/**
 * Simulation déterministe avancée par ticks discrets.
 * Ne dépend ni du framerate, ni de l'audio, ni du DOM.
 */
export class Simulation {
  readonly world: World;
  readonly timing: TimingConfig;
  private currentTick = -1;

  constructor(readonly level: LevelDefinition) {
    this.world = createWorld(level);
    this.timing = { ...DEFAULT_TIMING, bpm: level.bpm };
  }

  get tick(): number {
    return this.currentTick;
  }

  get completed(): boolean {
    return isComplete(this.world);
  }

  /** Avance d'un tick. Le BEAT éventuel est toujours en tête de liste. */
  step(tick: number): GameEvent[] {
    if (tick !== this.currentTick + 1) {
      throw new RangeError(`tick attendu ${this.currentTick + 1}, reçu ${tick}`);
    }
    this.currentTick = tick;
    return [...clockEvents(tick, this.timing), ...resolveTick(this.world, tick)];
  }

  reset(): void {
    this.currentTick = -1;
    resetRun(this.world);
  }

  place(kind: PlaceableKind, x: number, y: number, dir: Direction): Result<CarrierMachine> {
    return placeMachine(this.world, kind, x, y, dir);
  }

  rotate(x: number, y: number): Result<Direction> {
    return rotateMachine(this.world, x, y);
  }

  setDirection(x: number, y: number, dir: Direction): Result<Direction> {
    return setMachineDirection(this.world, x, y, dir);
  }

  remove(x: number, y: number): Result<{ readonly removedTokens: readonly MusicNoteToken[] }> {
    return removeMachine(this.world, x, y);
  }
}

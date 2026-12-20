import {
  cycleSourceCadence,
  cycleSourceOffset,
  placeMachine,
  removeMachine,
  rotateMachine,
  setGateStep,
  setMachineDirection,
} from "./actions";
import { clockEvents } from "./clock";
import { LEVELS, type LevelDefinition } from "./config/levels";
import { WORLD_MAP, type MapDefinition } from "./config/map";
import { DEFAULT_TIMING, type TimingConfig } from "./config/timing";
import type { GameEvent } from "./events";
import type { Direction } from "./grid";
import type { Machine, PlaceableKind } from "./machines";
import { resolveTick } from "./resolve";
import type { Result } from "./result";
import { restoreWorld, serializeWorld, type RestoreReport, type SaveData } from "./save";
import type { MusicNoteToken } from "./types";
import { createWorld, currentLevel, isComplete, resetRun, type World } from "./world";

/** Carte et suite de niveaux d'une partie. */
export interface GameSetup {
  readonly map: MapDefinition;
  readonly levels: readonly LevelDefinition[];
}

export const DEFAULT_SETUP: GameSetup = { map: WORLD_MAP, levels: LEVELS };

/**
 * Simulation déterministe avancée par ticks discrets, sur un monde persistant :
 * les niveaux se succèdent sans recréer le monde.
 * Ne dépend ni du framerate, ni de l'audio, ni du DOM.
 */
export class Simulation {
  readonly world: World;
  readonly timing: TimingConfig;
  private currentTick = -1;

  constructor(setup: GameSetup = DEFAULT_SETUP) {
    this.world = createWorld(setup.map, setup.levels);
    this.timing = { ...DEFAULT_TIMING, bpm: setup.map.bpm };
  }

  get tick(): number {
    return this.currentTick;
  }

  /** Niveau en cours, ou null en écoute libre. */
  get level(): LevelDefinition | null {
    return currentLevel(this.world);
  }

  /** Tous les niveaux sont terminés. */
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

  /** Sauvegarde de la partie (machines, niveau, progression), au format JSON. */
  save(): SaveData {
    return serializeWorld(this.world);
  }

  /** Recharge une sauvegarde dans une partie qui n'a pas encore commencé. */
  load(data: unknown): Result<RestoreReport> {
    return restoreWorld(this.world, data);
  }

  /** Stop : vide les particules ; les machines et la progression des niveaux sont conservées. */
  reset(): void {
    this.currentTick = -1;
    resetRun(this.world);
  }

  place(kind: PlaceableKind, x: number, y: number, dir: Direction): Result<Machine> {
    return placeMachine(this.world, kind, x, y, dir);
  }

  rotate(x: number, y: number): Result<Direction> {
    return rotateMachine(this.world, x, y);
  }

  setDirection(x: number, y: number, dir: Direction): Result<Direction> {
    return setMachineDirection(this.world, x, y, dir);
  }

  /** Change la cadence de la Source en (x, y) ; renvoie son nouvel intervalle en ticks. */
  cycleCadence(x: number, y: number): Result<number> {
    return cycleSourceCadence(this.world, x, y);
  }

  /** Décale la Source en (x, y) d'une croche ; renvoie son nouveau décalage en ticks. */
  cycleOffset(x: number, y: number): Result<number> {
    return cycleSourceOffset(this.world, x, y);
  }

  /** Ouvre ou ferme une case du séquenceur de la Porte en (x, y). */
  setGateStep(x: number, y: number, step: number, open: boolean): Result<boolean> {
    return setGateStep(this.world, x, y, step, open);
  }

  remove(x: number, y: number): Result<{ readonly removedTokens: readonly MusicNoteToken[] }> {
    return removeMachine(this.world, x, y);
  }
}

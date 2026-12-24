import {
  placeMachine,
  removeMachine,
  rotateMachine,
  setMachineDirection,
} from "./actions";
import { clockEvents } from "./clock";
import { LEVELS, type LevelDefinition } from "./config/levels";
import type { MapDefinition } from "./config/map";
import { DEFAULT_TIMING, type TimingConfig } from "./config/timing";
import { createWorldMap } from "./config/world-map";
import type { GameEvent } from "./events";
import type { Direction } from "./grid";
import type { Machine, PlaceableKind } from "./machines";
import { resolveTick } from "./resolve";
import type { Result } from "./result";
import { restoreWorld, serializeWorld, type RestoreReport, type SaveData } from "./save";
import type { ItemToken } from "./types";
import { createWorld, currentLevel, isComplete, resetRun, type World } from "./world";

/** Carte et suite de niveaux d'une partie. */
export interface GameSetup {
  readonly map: MapDefinition;
  readonly levels: readonly LevelDefinition[];
}

/** Partie du jeu, sur la carte tirée de la graine `seed`. */
export const gameSetup = (seed: number): GameSetup => ({ map: createWorldMap(seed), levels: LEVELS });

/**
 * Simulation déterministe avancée par ticks discrets, sur un monde persistant :
 * les niveaux se succèdent sans recréer le monde.
 * Ne dépend ni du framerate, ni de l'audio, ni du DOM.
 */
export class Simulation {
  readonly world: World;
  readonly timing: TimingConfig;
  private currentTick = -1;

  constructor(setup: GameSetup) {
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

  remove(x: number, y: number): Result<{ readonly removedTokens: readonly ItemToken[] }> {
    return removeMachine(this.world, x, y);
  }
}

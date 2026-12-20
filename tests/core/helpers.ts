import {
  C_MAJOR_PENTATONIC,
  Simulation,
  type Direction,
  type EventOfType,
  type GameEvent,
  type GameEventType,
  type GameSetup,
  type LevelDefinition,
  type MapDefinition,
  type PlaceableKind,
} from "../../src/core";

export const ALL_TOOLS: readonly PlaceableKind[] = ["source", "collector", "belt", "transposer", "splitter", "merger", "looper"];

/** Demande de test : des cercles Do, cible hors d'atteinte (le niveau ne se termine pas). */
export function testLevel(overrides: Partial<LevelDefinition> = {}): LevelDefinition {
  return { id: "test", name: "Test", shape: "circle", expectedNote: 0, target: 1000, tools: ALL_TOOLS, ...overrides } as LevelDefinition;
}

export interface SetupOptions extends Partial<Omit<MapDefinition, "scale" | "bpm">> {
  readonly tools?: readonly PlaceableKind[];
  readonly levels?: readonly LevelDefinition[];
}

/** Carte de test : grille 8×3 vide, sans bloc central ni gisement, tous les outils. */
export function makeSetup(options: SetupOptions = {}): GameSetup {
  const { tools, levels, ...map } = options;
  return {
    map: { width: 8, height: 3, bpm: 120, scale: C_MAJOR_PENTATONIC, deposits: [], ...map },
    levels: levels ?? [testLevel(tools ? { tools } : {})],
  };
}

/** Pose une ligne horizontale de machines de x0 à x1 inclus, et échoue si une pose est refusée. */
export function placeRow(
  sim: Simulation,
  kind: PlaceableKind,
  x0: number,
  x1: number,
  y: number,
  dir: Direction = "RIGHT",
): void {
  for (let x = x0; x <= x1; x++) {
    const result = sim.place(kind, x, y, dir);
    if (!result.ok) throw new Error(result.reason);
  }
}

/** Pose une machine et échoue si la pose est refusée. */
export function mustPlace(sim: Simulation, kind: PlaceableKind, x: number, y: number, dir: Direction = "RIGHT"): void {
  const result = sim.place(kind, x, y, dir);
  if (!result.ok) throw new Error(result.reason);
}

/** Avance de `count` ticks et renvoie les événements de chaque tick. */
export function run(sim: Simulation, count: number): GameEvent[][] {
  return Array.from({ length: count }, () => sim.step(sim.tick + 1));
}

export function ofType<T extends GameEventType>(events: readonly GameEvent[], type: T): EventOfType<T>[] {
  return events.filter((e): e is EventOfType<T> => e.type === type);
}

/**
 * Solution de référence du Niveau 1 sur la carte du jeu : Source sur le gisement de cercles
 * en (40, 49), tapis jusqu'en (44, 49), Collecteur sur l'emplacement gauche (45, 49) du bloc.
 */
export function buildLevel1(sim: Simulation): void {
  mustPlace(sim, "source", 40, 49);
  placeRow(sim, "belt", 41, 44, 49);
  mustPlace(sim, "collector", 45, 49);
}

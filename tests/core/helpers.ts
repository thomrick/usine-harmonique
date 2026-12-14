import {
  C_MAJOR_PENTATONIC,
  Simulation,
  type Direction,
  type EventOfType,
  type GameEvent,
  type GameEventType,
  type LevelDefinition,
  type PlaceableKind,
} from "../../src/core";

/** Niveau de test : grille 8×3 vide, tous les outils. */
export function makeLevel(overrides: Partial<LevelDefinition> = {}): LevelDefinition {
  return {
    id: "test",
    name: "Test",
    width: 8,
    height: 3,
    bpm: 120,
    scale: C_MAJOR_PENTATONIC,
    tools: ["belt", "transposer", "splitter", "merger", "looper"],
    sources: [],
    collectors: [],
    ...overrides,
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

/** Avance de `count` ticks et renvoie les événements de chaque tick. */
export function run(sim: Simulation, count: number): GameEvent[][] {
  return Array.from({ length: count }, () => sim.step(sim.tick + 1));
}

export function ofType<T extends GameEventType>(events: readonly GameEvent[], type: T): EventOfType<T>[] {
  return events.filter((e): e is EventOfType<T> => e.type === type);
}

/** Niveau 1 résolu : tapis de x=2 à x=7, transpositeurs aux positions données. */
export function buildLevel1(sim: Simulation, transposerXs: readonly number[]): void {
  for (let x = 2; x <= 7; x++) {
    const kind: PlaceableKind = transposerXs.includes(x) ? "transposer" : "belt";
    const result = sim.place(kind, x, 2, "RIGHT");
    if (!result.ok) throw new Error(result.reason);
  }
}

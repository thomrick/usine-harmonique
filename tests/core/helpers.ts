import {
  C_MAJOR_PENTATONIC,
  isSheet,
  Simulation,
  type Direction,
  type EventOfType,
  type GameEvent,
  type GameEventType,
  type GameSetup,
  type ItemToken,
  type LevelDefinition,
  type MapDefinition,
  type MusicNoteToken,
  type NoteExpectation,
  type PlaceableKind,
  type Shape,
} from "../../src/core";

export const ALL_TOOLS: readonly PlaceableKind[] = ["source", "belt", "transposer", "splitter", "merger", "looper", "printer", "assembler"];

/** Options d'une demande de test à une seule part : forme, nombre, note attendue (Do par défaut). */
export type TestLevelOptions = Partial<Pick<LevelDefinition, "id" | "tools">> & {
  readonly shape?: Shape;
  readonly target?: number;
  readonly expectedNote?: number;
  readonly expectedChord?: readonly number[];
  readonly acceptedNotes?: readonly number[];
};

/** Demande de test : des cercles Do, cible hors d'atteinte (le niveau ne se termine pas). */
export function testLevel(options: TestLevelOptions = {}): LevelDefinition {
  const { id = "test", tools = ALL_TOOLS, target = 1000, shape = "circle", ...note } = options;
  const expectation = (Object.keys(note).length > 0 ? note : { expectedNote: 0 }) as NoteExpectation;
  return { id, tools, quotas: [{ kind: "note", shape, count: target, ...expectation }] };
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

/** Exige que l'action réussisse (pour les solutions de référence). */
export function must(result: { readonly ok: boolean; readonly reason?: string }): void {
  if (!result.ok) throw new Error(result.reason);
}

/** Progressions successives (tick relatif, total) jusqu'à la fin du niveau. */
export function progressUntilDone(allTicks: readonly (readonly GameEvent[])[]): (readonly [number, number])[] {
  const done = allTicks.findIndex((events) => ofType(events, "LEVEL_COMPLETE").length > 0);
  const ticks = done === -1 ? allTicks : allTicks.slice(0, done + 1);
  return ticks.flatMap((events, i) => ofType(events, "GOAL_PROGRESS").map((e) => [i, e.progress] as const));
}

/** Exige que la particule soit une Note. */
export function asNote(token: ItemToken | undefined): MusicNoteToken {
  if (!token || isSheet(token)) throw new Error("Note attendue");
  return token;
}

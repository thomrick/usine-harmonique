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
  type NoteExpectation,
  type PlaceableKind,
  type Shape,
} from "../../src/core";

export const ALL_TOOLS: readonly PlaceableKind[] = ["source", "belt", "transposer", "splitter", "merger", "looper"];

/** Options d'une demande de test à une seule part : forme, nombre, note attendue (Do par défaut). */
export type TestLevelOptions = Partial<Pick<LevelDefinition, "id" | "name" | "tools">> & {
  readonly shape?: Shape;
  readonly target?: number;
  readonly expectedNote?: number;
  readonly expectedChord?: readonly number[];
  readonly acceptedNotes?: readonly number[];
};

/** Demande de test : des cercles Do, cible hors d'atteinte (le niveau ne se termine pas). */
export function testLevel(options: TestLevelOptions = {}): LevelDefinition {
  const { id = "test", name = "Test", tools = ALL_TOOLS, target = 1000, shape = "circle", ...note } = options;
  const expectation = (Object.keys(note).length > 0 ? note : { expectedNote: 0 }) as NoteExpectation;
  return { id, name, tools, quotas: [{ shapes: [shape], count: target, ...expectation }] };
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
function must(result: { readonly ok: boolean; readonly reason?: string }): void {
  if (!result.ok) throw new Error(result.reason);
}

/**
 * Solution de référence du Niveau 1 : Source sur le gisement de triangles en (60, 50) vers la gauche,
 * 5 tapis jusqu'au Collecteur déjà attaché en (54, 50), côté droit du bloc.
 */
export function buildLevel1(sim: Simulation): void {
  mustPlace(sim, "source", 60, 50, "LEFT");
  placeRow(sim, "belt", 55, 59, 50, "LEFT");
}

/**
 * Solution de référence du Niveau 2, la ligne de triangles gardée : Source sur le gisement de cercles
 * en (39, 49), 5 tapis jusqu'au Collecteur en (45, 49), côté gauche. Même longueur que les triangles.
 */
export function buildLevel2(sim: Simulation): void {
  mustPlace(sim, "source", 39, 49, "RIGHT");
  placeRow(sim, "belt", 40, 44, 49, "RIGHT");
}

/**
 * Solution de référence du Niveau 3 : la Source des cercles passe à un temps sur deux. Sa ligne a déjà
 * la longueur de celle des triangles : les cercles tombent avec eux, sur les temps 2 et 4.
 */
export function buildLevel3(sim: Simulation): void {
  must(sim.cycleCadence(39, 49));
}

/**
 * Solution de référence du Niveau 4 : une ligne de carrés à un temps sur deux, 9 tapis (un temps de plus
 * que les autres lignes) : les carrés tombent avec les triangles sur les temps 1 et 3.
 */
export function buildLevel4(sim: Simulation): void {
  mustPlace(sim, "source", 50, 35, "DOWN");
  for (let y = 36; y <= 44; y++) mustPlace(sim, "belt", 50, y, "DOWN");
  must(sim.cycleCadence(50, 35));
}

/** Solutions de référence, dans l'ordre : chacune part de l'usine laissée par les précédentes. */
const BUILDERS: readonly ((sim: Simulation) => void)[] = [buildLevel1, buildLevel2, buildLevel3, buildLevel4];

/** Partie au début du niveau `n` (1 à 5, 5 : partie finie), les niveaux précédents résolus par leur solution. */
export function atLevel(n: number): Simulation {
  const sim = new Simulation();
  for (const build of BUILDERS.slice(0, n - 1)) {
    const level = sim.level;
    build(sim);
    for (let i = 0; i < 400 && sim.level === level; i++) sim.step(sim.tick + 1);
    if (sim.level === level) throw new Error(`Solution de référence du niveau ${level?.id} sans effet`);
  }
  return sim;
}

/** Progressions successives (tick relatif, total) jusqu'à la fin du niveau. */
export function progressUntilDone(allTicks: readonly (readonly GameEvent[])[]): (readonly [number, number])[] {
  const done = allTicks.findIndex((events) => ofType(events, "LEVEL_COMPLETE").length > 0);
  const ticks = done === -1 ? allTicks : allTicks.slice(0, done + 1);
  return ticks.flatMap((events, i) => ofType(events, "GOAL_PROGRESS").map((e) => [i, e.progress] as const));
}

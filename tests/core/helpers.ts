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

export const ALL_TOOLS: readonly PlaceableKind[] = ["source", "belt", "transposer", "splitter", "merger", "looper"];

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
 * en (40, 49), tapis jusqu'au Collecteur déjà attaché en (45, 49), côté gauche du bloc.
 */
export function buildLevel1(sim: Simulation): void {
  mustPlace(sim, "source", 40, 49);
  placeRow(sim, "belt", 41, 44, 49);
}

/**
 * Solution de référence du Niveau 2, ajoutée à celle du Niveau 1 (le monde est conservé) :
 * Source sur le gisement de triangles en (60, 50) vers la gauche, tapis jusqu'au Collecteur
 * déjà attaché en (54, 50), côté droit du bloc.
 */
export function buildLevel2(sim: Simulation): void {
  mustPlace(sim, "source", 60, 50, "LEFT");
  placeRow(sim, "belt", 55, 59, 50, "LEFT");
}

/**
 * Solution de référence du Niveau 3, ajoutée à celles des Niveaux 1 et 2 : Source sur le
 * gisement de carrés en (50, 41) vers le bas, tapis jusqu'au Collecteur en (50, 45), côté haut.
 */
export function buildLevel3(sim: Simulation): void {
  mustPlace(sim, "source", 50, 41, "DOWN");
  for (let y = 42; y <= 44; y++) mustPlace(sim, "belt", 50, y, "DOWN");
}

/** Exige que l'action réussisse (pour les solutions de référence). */
function must(result: { readonly ok: boolean; readonly reason?: string }): void {
  if (!result.ok) throw new Error(result.reason);
}

/**
 * Solution de référence du Niveau 4, à partir du monde des Niveaux 1 à 3 : la ligne des cercles
 * (4 tapis) recule d'une case pour avoir 5 tapis, comme celle des triangles : ils arrivent ensemble.
 */
export function buildLevel4(sim: Simulation): void {
  must(sim.remove(40, 49));
  mustPlace(sim, "belt", 40, 49, "RIGHT");
  mustPlace(sim, "source", 39, 49, "RIGHT");
}

/**
 * Solution de référence du Niveau 5 : la ligne des carrés (3 tapis) passe à 5 tapis, comme les
 * triangles, et à un temps sur deux ; cette longueur la place sur les temps 2 et 4.
 */
export function buildLevel5(sim: Simulation): void {
  must(sim.remove(50, 41));
  mustPlace(sim, "belt", 50, 41, "DOWN");
  mustPlace(sim, "belt", 50, 40, "DOWN");
  mustPlace(sim, "source", 50, 39, "DOWN");
  must(sim.cycleCadence(50, 39));
}

/**
 * Solution de référence du Niveau 6 : les cercles passent à un temps sur deux, avec 4 tapis de plus
 * (9) : ils arrivent un temps avant ou après les carrés, sur les temps 1 et 3.
 */
export function buildLevel6(sim: Simulation): void {
  must(sim.remove(39, 49));
  placeRow(sim, "belt", 36, 39, 49, "RIGHT");
  mustPlace(sim, "source", 35, 49, "RIGHT");
  must(sim.cycleCadence(35, 49));
}

/** Solutions de référence, dans l'ordre : chacune part du monde laissé par les précédentes. */
const BUILDERS: readonly ((sim: Simulation) => void)[] = [buildLevel1, buildLevel2, buildLevel3, buildLevel4, buildLevel5, buildLevel6];

/** Partie au début du niveau `n` (1 à 6) : les niveaux précédents résolus par leur solution de référence. */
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

/** Jusqu'à la fin du niveau, les 16 derniers temps réussis comptent de 1 à 16, à une noire d'écart. */
export function streakOf(allTicks: readonly (readonly GameEvent[])[]): boolean {
  const done = allTicks.findIndex((events) => ofType(events, "LEVEL_COMPLETE").length > 0);
  const ticks = done === -1 ? allTicks : allTicks.slice(0, done + 1);
  const steps = ticks.flatMap((events, i) => ofType(events, "GOAL_PROGRESS").map((e) => [i, e.progress] as const));
  const last = steps.slice(-16);
  return last.length === 16 && last.every(([t, p], i) => p === i + 1 && (i === 0 || t - (last[i - 1]?.[0] ?? 0) === 4));
}

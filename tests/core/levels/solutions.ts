import { stepsOf, type Direction, type PlaceableKind, Simulation } from "../../../src/core";
import { must, mustPlace, placeRow } from "../helpers";

/**
 * Solutions de référence des neuf niveaux, sur la carte du jeu (docs/02-mvp-specs.md §2quater) :
 * chacune part de l'usine laissée par les précédentes.
 */

/** Pose une suite de machines de même sorte et même orientation. */
function line(sim: Simulation, kind: PlaceableKind, cells: readonly (readonly [number, number])[], dir: Direction): void {
  for (const [x, y] of cells) mustPlace(sim, kind, x, y, dir);
}

const range = (from: number, to: number): number[] =>
  Array.from({ length: Math.abs(to - from) + 1 }, (_, i) => from + i * Math.sign(to - from || 1));

/** Remplace la machine en (x, y) par `kind`, même orientation. */
function swap(sim: Simulation, kind: PlaceableKind, x: number, y: number, dir: Direction): void {
  must(sim.remove(x, y));
  mustPlace(sim, kind, x, y, dir);
}

/** Règle une Source : `cadence` pressions de C, puis `offset` pressions de V. */
function tune(sim: Simulation, x: number, y: number, cadence: number, offset = 0): void {
  for (let i = 0; i < cadence; i++) must(sim.cycleCadence(x, y));
  for (let i = 0; i < offset; i++) must(sim.cycleOffset(x, y));
}

/** Programme la Porte en (x, y) d'après la partition du niveau en cours (« Recopier la partition »). */
function programGate(sim: Simulation, x: number, y: number, degree: number): void {
  const score = sim.level?.score;
  if (!score) throw new Error("Pas de partition");
  for (const step of stepsOf(score, sim.world.scale, { shape: "circle", index: degree })) must(sim.setGateStep(x, y, step, true));
}

/** Niveau 1 : Source de charleston (35, 21) vers la gauche, 6 tapis jusqu'au Collecteur (28, 21). */
export function buildLevel1(sim: Simulation): void {
  mustPlace(sim, "source", 35, 21, "LEFT");
  placeRow(sim, "belt", 29, 34, 21, "LEFT");
}

/** Niveau 2 : le charleston passe à la croche (C une fois : noire → croche). */
export function buildLevel2(sim: Simulation): void {
  tune(sim, 35, 21, 1);
}

/** Niveau 3 : caisse claire (35, 25) → Collecteur (28, 25), à la blanche décalée d'un temps (2 croches). */
export function buildLevel3(sim: Simulation): void {
  mustPlace(sim, "source", 35, 25, "LEFT");
  placeRow(sim, "belt", 29, 34, 25, "LEFT");
  tune(sim, 35, 25, 2, 2);
}

/**
 * Niveau 4 : deux Sources de grosse caisse, réunies sur un même tapis vers le Collecteur (28, 26) :
 * une blanche (1 et 3) en (35, 29), une ronde décalée de 5 croches (le « et » du 3) en (35, 28).
 */
export function buildLevel4(sim: Simulation): void {
  mustPlace(sim, "source", 35, 29, "LEFT");
  placeRow(sim, "belt", 30, 34, 29, "LEFT");
  line(sim, "belt", [[29, 29], [29, 28], [29, 27]], "UP");
  mustPlace(sim, "belt", 29, 26, "LEFT");
  mustPlace(sim, "source", 35, 28, "LEFT");
  placeRow(sim, "belt", 30, 34, 28, "LEFT");
  tune(sim, 35, 29, 2);
  tune(sim, 35, 28, 3, 5);
}

/** Niveau 5 : Do (22, 35) et Do aigu (25, 35) vers le haut, à la noire, l'aigu décalé d'une croche. */
export function buildLevel5(sim: Simulation): void {
  for (const x of [22, 25]) {
    mustPlace(sim, "source", x, 35, "UP");
    line(sim, "belt", range(34, 29).map((y) => [x, y] as const), "UP");
  }
  tune(sim, 25, 35, 0, 1);
}

/** Niveau 6 : un Harmoniseur sur chaque ligne de basse. */
export function buildLevel6(sim: Simulation): void {
  for (const x of [22, 25]) swap(sim, "harmonizer", x, 30, "UP");
}

/** Une ligne de mélodie vers la droite : Source à la croche en (12, y), Porte en (14, y). */
function melodyWest(sim: Simulation, y: number, degree: number, path: readonly (readonly [number, number, Direction])[]): void {
  mustPlace(sim, "source", 12, y, "RIGHT");
  for (const [x, py, dir] of path) mustPlace(sim, x === 14 && py === y ? "gate" : "belt", x, py, dir);
  tune(sim, 12, y, 1);
  programGate(sim, 14, y, degree);
}

/** Niveau 7 : les Mi, de (12, 29) au Collecteur (19, 26), par une Porte en (14, 29). */
export function buildLevel7(sim: Simulation): void {
  melodyWest(sim, 29, 2, [
    ...range(13, 17).map((x) => [x, 29, "RIGHT"] as const),
    [18, 29, "UP"], [18, 28, "UP"], [18, 27, "UP"], [18, 26, "RIGHT"],
  ]);
}

/** Niveau 8 : les Sol (22, 12) et le La (25, 12), vers le bas, chacun par sa Porte. */
export function buildLevel8(sim: Simulation): void {
  for (const [x, degree] of [[22, 3], [25, 4]] as const) {
    mustPlace(sim, "source", x, 12, "DOWN");
    for (const y of range(13, 18)) mustPlace(sim, y === 14 ? "gate" : "belt", x, y, "DOWN");
    tune(sim, x, 12, 1);
    programGate(sim, x, 14, degree);
  }
}

/** Niveau 9 : les Do (12, 21) et les Ré (12, 25), tout droit vers les Collecteurs (19, 21) et (19, 25). */
export function buildLevel9(sim: Simulation): void {
  for (const [y, degree] of [[21, 0], [25, 1]] as const) {
    melodyWest(sim, y, degree, range(13, 18).map((x) => [x, y, "RIGHT"] as const));
  }
}

/** Solutions de référence, dans l'ordre : chacune part de l'usine laissée par les précédentes. */
export const BUILDERS: readonly ((sim: Simulation) => void)[] = [
  buildLevel1, buildLevel2, buildLevel3, buildLevel4, buildLevel5, buildLevel6, buildLevel7, buildLevel8, buildLevel9,
];

/** Partie au début du niveau `n` (1 à 10, 10 : partie finie), les niveaux précédents résolus par leur solution. */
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


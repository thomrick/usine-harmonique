import { gameSetup, Simulation, type Direction, type Vec2 } from "../../../src/core";
import { mustPlace } from "../helpers";

/**
 * Solutions de référence des niveaux (docs/02-mvp-specs.md §4), sur la carte de la graine `SEED` :
 * chacune part de l'usine laissée par la précédente.
 */

/** Triangles au nord du bloc (93..99, 81..86), Mesures au sud-est (111..117, 104..109). */
export const SEED = 3;

export const newGame = (): Simulation => new Simulation(gameSetup(SEED));

const at = (x: number, y: number): Vec2 => ({ x, y });

/** Pose des tapis de `points[0]` au dernier point, en ligne droite d'un point au suivant ; le dernier tapis va vers `exit`. */
export function layBelts(sim: Simulation, points: readonly Vec2[], exit: Direction): void {
  for (let i = 0; i < points.length; i++) {
    const [from, to] = [points[i], points[i + 1]];
    if (!from) continue;
    if (!to) return mustPlace(sim, "belt", from.x, from.y, exit);
    const [sx, sy] = [Math.sign(to.x - from.x), Math.sign(to.y - from.y)];
    const dir: Direction = sx > 0 ? "RIGHT" : sx < 0 ? "LEFT" : sy > 0 ? "DOWN" : "UP";
    for (let { x, y } = from; x !== to.x || y !== to.y; x += sx, y += sy) mustPlace(sim, "belt", x, y, dir);
  }
}

/** Niveau 1 : une Source de triangles, droit vers le Récepteur (97, 95). */
export function buildLevel1(sim: Simulation): void {
  mustPlace(sim, "source", 97, 86, "DOWN");
  layBelts(sim, [at(97, 87), at(97, 94)], "DOWN");
}

/**
 * Niveau 2 : un Imprimeur vers la gauche, de (106, 91) à (99, 91). Quatre Sources de triangles arrivent
 * par le haut sur les emplacements 1, 3, 5 et 7 ; les Mesures entrent par la droite et sortent vers
 * le Récepteur (98, 95).
 */
export function buildLevel2(sim: Simulation): void {
  mustPlace(sim, "printer", 106, 91, "LEFT");
  layBelts(sim, [at(98, 91), at(98, 94)], "DOWN");
  for (const [x, y, slotX] of [[98, 82, 106], [99, 83, 104], [99, 84, 102], [99, 85, 100]] as const) {
    mustPlace(sim, "source", x, y, "RIGHT");
    layBelts(sim, [at(x + 1, y), at(slotX, y), at(slotX, 90)], "DOWN");
  }
  mustPlace(sim, "source", 115, 104, "UP");
  layBelts(sim, [at(115, 103), at(115, 91), at(107, 91)], "LEFT");
}

/** Solutions de référence, dans l'ordre : chacune part de l'usine laissée par les précédentes. */
export const BUILDERS: readonly ((sim: Simulation) => void)[] = [buildLevel1, buildLevel2];

/** Partie au début du niveau `n` (au-delà du dernier : partie finie), les niveaux précédents résolus par leur solution. */
export function atLevel(n: number): Simulation {
  const sim = newGame();
  for (const build of BUILDERS.slice(0, n - 1)) {
    const level = sim.level;
    build(sim);
    for (let i = 0; i < 400 && sim.level === level; i++) sim.step(sim.tick + 1);
    if (sim.level === level) throw new Error(`Solution de référence du niveau ${level?.id} sans effet`);
  }
  return sim;
}
